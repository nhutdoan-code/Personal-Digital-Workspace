package dev.pdw.api.code;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.AbstractWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;

/**
 * Live editing of one file by several people (v0.4.0). The browsers run a CRDT (Yjs) and keep the text
 * in sync themselves; this server is only a relay with a memory: it keeps the document updates of
 * each room (project + branch + file) so a newcomer catches up, forwards them to everyone else, and
 * forwards cursor positions (awareness) without keeping them. It never reads the text, so it cannot
 * corrupt it; the text is saved by the browsers through the normal, permission-checked file route.
 *
 * Frames are binary, first byte = type: 0 doc update, 1 awareness, 2 init (server: you are first,
 * load the file), 3 snapshot (client: replaces the stored updates), 4 compact (server: send a
 * snapshot), 5 ready (server: history sent). A read-only member's doc updates are dropped.
 */
public class CodeLive extends AbstractWebSocketHandler {

    static final byte UPDATE = 0, AWARENESS = 1, INIT = 2, SNAPSHOT = 3, COMPACT = 4, READY = 5;
    private static final int COMPACT_AFTER = 300;
    private static final long COMPACT_BYTES = 2_000_000;

    static final class Room {
        final List<byte[]> updates = new ArrayList<>();
        final Map<String, WebSocketSession> members = new ConcurrentHashMap<>();
        long bytes;
        String initBy;
        boolean compacting;
    }

    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    static String room(WebSocketSession s) {
        return (String) s.getAttributes().get("room");
    }

    private static boolean canWrite(WebSocketSession s) {
        return Boolean.TRUE.equals(s.getAttributes().get("write"));
    }

    private static BinaryMessage frame(byte type, byte[] body) {
        ByteBuffer b = ByteBuffer.allocate(1 + body.length);
        b.put(type).put(body).flip();
        return new BinaryMessage(b);
    }

    private static void send(WebSocketSession s, BinaryMessage m) {
        try {
            if (s.isOpen()) s.sendMessage(m);
        } catch (IOException | IllegalStateException ignored) {
            // a slow or gone member: the decorator drops it, the close handler cleans up
        }
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession raw) {
        var s = new ConcurrentWebSocketSessionDecorator(raw, 10_000, 8 * 1024 * 1024);
        Room r = rooms.computeIfAbsent(room(raw), k -> new Room());
        synchronized (r) {
            r.members.put(raw.getId(), s);
            for (byte[] u : r.updates) send(s, frame(UPDATE, u));
            if (r.updates.isEmpty() && r.initBy == null && canWrite(raw)) {
                r.initBy = raw.getId();
                send(s, frame(INIT, new byte[0]));
            }
            send(s, frame(READY, new byte[0]));
        }
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession raw, BinaryMessage message) {
        Room r = rooms.get(room(raw));
        if (r == null) return;
        ByteBuffer b = message.getPayload();
        if (!b.hasRemaining()) return;
        byte type = b.get();
        byte[] body = new byte[b.remaining()];
        b.get(body);
        synchronized (r) {
            switch (type) {
                case UPDATE -> {
                    if (!canWrite(raw)) return;
                    r.updates.add(body);
                    r.bytes += body.length;
                    if (raw.getId().equals(r.initBy)) r.initBy = null;
                    broadcast(r, raw.getId(), frame(UPDATE, body));
                    if (!r.compacting && (r.updates.size() > COMPACT_AFTER || r.bytes > COMPACT_BYTES)) {
                        r.compacting = true;
                        send(r.members.get(raw.getId()), frame(COMPACT, new byte[0]));
                    }
                }
                case SNAPSHOT -> {
                    if (!canWrite(raw)) return;
                    r.updates.clear();
                    r.updates.add(body);
                    r.bytes = body.length;
                    r.compacting = false;
                }
                case AWARENESS -> broadcast(r, raw.getId(), frame(AWARENESS, body));
                default -> { /* ignore */ }
            }
        }
    }

    private static void broadcast(Room r, String from, BinaryMessage m) {
        for (var e : r.members.entrySet()) if (!e.getKey().equals(from)) send(e.getValue(), m);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession raw, CloseStatus status) {
        String key = room(raw);
        Room r = rooms.get(key);
        if (r == null) return;
        synchronized (r) {
            r.members.remove(raw.getId());
            if (r.members.isEmpty()) { rooms.remove(key); return; }
            if (raw.getId().equals(r.initBy)) {
                r.initBy = null;
                if (r.updates.isEmpty()) {
                    for (var m : r.members.values()) {
                        if (canWrite(m)) { r.initBy = m.getId(); send(m, frame(INIT, new byte[0])); break; }
                    }
                }
            }
            if (r.compacting) r.compacting = false;
        }
    }

    /** Ends every live room of a project (e.g. after a commit or a disconnect), so editors reload. */
    public void closeProject(String project) {
        for (var e : rooms.entrySet()) {
            if (!e.getKey().startsWith(project + "|")) continue;
            for (var m : e.getValue().members.values()) {
                try { m.close(new CloseStatus(4000, "reload")); } catch (IOException ignored) { /* gone */ }
            }
        }
    }

    int roomCount() {
        return rooms.size();
    }
}
