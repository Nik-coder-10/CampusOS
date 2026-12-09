import type { ConnectorMode } from "@campusos/shared-types";
import { UnsupportedConnectorModeError } from "./errors";
import { JecrcMastersoftDemoConnector } from "./jecrc-mastersoft";
import type { ErpConnector } from "./interfaces";

export * from "./errors";
export * from "./interfaces";
export { JecrcMastersoftDemoConnector } from "./jecrc-mastersoft";

/** Server-side only: reads process.env and must never be bundled into the client. */
export function resolveConnectorMode(
  envMode: string | undefined = process.env.ERP_CONNECTOR_MODE,
): ConnectorMode {
  const mode = (envMode ?? "demo").trim().toLowerCase();
  if (mode === "demo") return "demo";
  if (mode === "live") {
    throw new UnsupportedConnectorModeError(
      "Live ERP mode is intentionally unavailable: no authorized JECRC/Mastersoft integration exists yet.",
    );
  }
  throw new UnsupportedConnectorModeError(`Unknown ERP_CONNECTOR_MODE value: ${mode}`);
}

export function getErpConnector(): ErpConnector {
  const mode = resolveConnectorMode();
  if (mode === "demo") return new JecrcMastersoftDemoConnector();
  throw new UnsupportedConnectorModeError(
    "No live connector is registered. See docs/erp-integration.md before enabling one.",
  );
}
