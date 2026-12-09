export class ErpConnectorError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ErpConnectorError";
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Used for capabilities that exist only as an interface, not an implementation. */
export class NotImplementedError extends ErpConnectorError {
  constructor(feature: string) {
    super(
      "NOT_IMPLEMENTED",
      `${feature} is not implemented. The only available adapter is the explicitly labelled demo adapter; no ERP login or submission is performed.`,
    );
    this.name = "NotImplementedError";
  }
}

export class UnsupportedConnectorModeError extends ErpConnectorError {
  constructor(reason: string) {
    super("UNSUPPORTED_MODE", reason);
    this.name = "UnsupportedConnectorModeError";
  }
}
