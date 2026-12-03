declare module "mammoth/mammoth.browser" {
  interface ExtractResult {
    value: string;
    messages: unknown[];
  }
  interface BrowserInput {
    arrayBuffer: ArrayBuffer;
  }
  export function extractRawText(input: BrowserInput): Promise<ExtractResult>;
  const mammoth: {
    extractRawText: typeof extractRawText;
  };
  export default mammoth;
}
