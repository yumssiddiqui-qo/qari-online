declare module "@mlc-ai/web-llm" {
  // Optional dependency — types are intentionally loose.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function CreateMLCEngine(...args: any[]): Promise<any>;
}
