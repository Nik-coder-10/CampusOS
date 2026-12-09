import type { ConnectorMode } from "@campusos/shared-types";
import { UnsupportedConnectorModeError } from "./errors.ts";
import { JecrcMastersoftDemoConnector } from "./jecrc-mastersoft/index.ts";
import type { ErpConnector } from "./interfaces.ts";

export * from "./errors.ts";
export * from "./interfaces.ts";
export * from "./integration-contracts.ts";
export { JecrcMastersoftDemoConnector } from "./jecrc-mastersoft/index.ts";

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
