/** What a section of the assistant powers, as small tags under its title. */
export function AssistantUses({ uses }: { uses: readonly string[] }) {
  return (
    <ul aria-label="Qué hace" className="flex flex-wrap gap-2">
      {uses.map((use) => (
        <li key={use} className="bg-muted text-muted-foreground rounded-md px-2 py-1 text-xs">
          {use}
        </li>
      ))}
    </ul>
  );
}
