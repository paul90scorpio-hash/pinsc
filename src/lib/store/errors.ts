export class StoreFullError extends Error {
  constructor() {
    super("Report store is full");
    this.name = "StoreFullError";
  }
}
