export type IdPrefix = "ORD" | "TOP" | "BNS" | "TKT";

export interface IIdGenerator {
  generate(prefix: IdPrefix): string;
}
