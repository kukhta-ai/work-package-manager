export interface ExecutionRequirements {
  independent?: boolean;
  workspace?: "dedicated";
  nativeContext?: boolean;
  tools?: string[];
}
export interface ExecutionCapabilities {
  independent: boolean;
  workspace: boolean;
  nativeContext: boolean;
  tools: string[];
}
export const requirementsSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    independent: { type: "boolean" },
    workspace: { const: "dedicated" },
    nativeContext: { type: "boolean" },
    tools: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", pattern: "^[a-z][a-z0-9-]*$" },
    },
  },
} as const;

/** Return unsatisfied operation requirements; prepared files never imply native discovery. */
export function missingCapabilities(
  requirements: ExecutionRequirements,
  capabilities: ExecutionCapabilities,
): string[] {
  return [
    ...(requirements.independent && !capabilities.independent ? ["independent"] : []),
    ...(requirements.workspace && !capabilities.workspace ? ["workspace"] : []),
    ...(requirements.nativeContext && !capabilities.nativeContext ? ["nativeContext"] : []),
    ...(requirements.tools ?? [])
      .filter((tool) => !capabilities.tools.includes(tool))
      .map((tool) => `tool:${tool}`),
  ];
}
