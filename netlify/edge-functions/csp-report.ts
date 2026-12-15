import { handleCspReport } from "../../src/edge-shared/cspReport.ts";

// F-M4: CSP violation reports. Path is declared in netlify.toml.
export default (request: Request): Promise<Response> => handleCspReport(request);
