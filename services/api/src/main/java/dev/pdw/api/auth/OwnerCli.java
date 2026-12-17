package dev.pdw.api.auth;

import java.io.BufferedReader;
import java.io.Console;
import java.io.InputStreamReader;
import java.util.List;

import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;

import dev.pdw.api.PdwApiApplication;

/**
 * Server-side owner commands. Whoever can run these has shell access to the server, which is the
 * root of trust for a self-hosted, single-user workspace.
 *
 *   java -jar app.jar set-password     asks for a new password (hidden input, or one line on stdin)
 *   java -jar app.jar reset-password   generates a random password and prints it
 *
 * Both print 10 new recovery codes and invalidate the old ones. In Docker:
 *   docker compose exec api java -jar /app/app.jar set-password
 */
public final class OwnerCli {

    private static BufferedReader stdin;

    private OwnerCli() {}

    public static boolean handles(String[] args) {
        return args.length > 0 && (args[0].equals("set-password") || args[0].equals("reset-password"));
    }

    public static void run(String[] args) throws Exception {
        System.setOut(new java.io.PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.out), true, java.nio.charset.StandardCharsets.UTF_8));
        System.setErr(new java.io.PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.err), true, java.nio.charset.StandardCharsets.UTF_8));
        String password;
        if (args[0].equals("reset-password")) {
            password = Passwords.newPassword();
        } else {
            password = read("Mật khẩu mới / New password: ");
            String again = read("Nhập lại / Repeat: ");
            if (!password.equals(again)) fail("Hai lần nhập không khớp. / The two entries differ.");
            if (password.length() < Passwords.MIN_LENGTH) fail("Mật khẩu cần ít nhất " + Passwords.MIN_LENGTH + " ký tự. / At least " + Passwords.MIN_LENGTH + " characters.");
        }
        try (var ctx = new SpringApplicationBuilder(PdwApiApplication.class).web(WebApplicationType.NONE).logStartupInfo(false)
                .properties("spring.main.banner-mode=off", "logging.level.root=WARN").run()) {
            List<String> codes = ctx.getBean(AuthService.class).setPassword(password);
            System.out.println();
            if (args[0].equals("reset-password")) System.out.println("Mật khẩu mới / New password:  " + password);
            else System.out.println("Đã đặt mật khẩu. / Password set.");
            System.out.println();
            System.out.println("Mã khôi phục (mỗi mã dùng một lần, cất ở nơi an toàn) / Recovery codes (one-time):");
            for (String c : codes) System.out.println("  " + c);
            System.out.println();
            System.out.println("Các phiên đang mở trên máy chủ đang chạy vẫn còn đến khi khởi động lại API.");
        }
    }

    private static String read(String prompt) throws Exception {
        Console c = System.console();
        if (c != null) {
            char[] p = c.readPassword(prompt);
            return p == null ? "" : new String(p);
        }
        System.out.print(prompt);
        if (stdin == null) stdin = new BufferedReader(new InputStreamReader(System.in, java.nio.charset.StandardCharsets.UTF_8));
        String line = stdin.readLine();
        System.out.println();
        return line == null ? "" : line;
    }

    private static void fail(String msg) {
        System.err.println(msg);
        System.exit(2);
    }
}
