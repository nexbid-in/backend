export type IdPrefix = "ORD" | "TOP" | "BNS";

export interface IIdGenerator {
  generate(prefix: IdPrefix): string;
}
