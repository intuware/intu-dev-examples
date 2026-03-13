interface IntuMap {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  has(key: string): boolean;
  delete(key: string): boolean;
}

interface IntuMessage {
  body: unknown;
  transport?: string;
  contentType?: string;
  http?: { method?: string; path?: string; headers?: Record<string, string>; query?: Record<string, string> };
  file?: { name?: string; directory?: string; size?: number };
  kafka?: { topic?: string; partition?: number; offset?: number; key?: string; headers?: Record<string, string> };
  tcp?: { remoteAddress?: string; remotePort?: number };
  smtp?: { from?: string; to?: string[]; subject?: string };
  dicom?: { callingAE?: string; calledAE?: string; sopClassUID?: string; sopInstanceUID?: string };
  database?: { query?: string; row?: Record<string, unknown> };
}

interface IntuContext {
  channelId: string;
  correlationId: string;
  messageId: string;
  timestamp: string;
  inboundDataType?: string;
  outboundDataType?: string;
  destinationName?: string;
  sourceMessage?: IntuMessage;
  globalMap: IntuMap;
  channelMap: IntuMap;
  responseMap: IntuMap;
  connectorMap?: IntuMap;
}
