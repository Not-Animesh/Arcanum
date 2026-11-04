
import type { ReactNode } from "react";

export default function WorkspaceLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="min-h-dvh w-full overflow-hidden bg-background text-foreground">
            {children}
        </div>
    );
}
