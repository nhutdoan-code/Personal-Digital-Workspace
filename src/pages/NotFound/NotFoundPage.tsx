import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { EmptyState, Button } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <Page>
      <EmptyState
        icon={FileQuestion}
        title="Nothing at this address"
        body="The page or item may have been moved or removed."
        className="py-24"
        action={<Link to="/"><Button size="sm" tabIndex={-1}>Go to overview</Button></Link>}
      />
    </Page>
  );
}
