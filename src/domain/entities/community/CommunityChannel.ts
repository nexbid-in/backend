import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const CommunityChannelType = {
  PUBLIC: "PUBLIC",
  ANNOUNCEMENT: "ANNOUNCEMENT",
} as const;

export type CommunityChannelType =
  (typeof CommunityChannelType)[keyof typeof CommunityChannelType];

export interface CommunityChannelProps {
  id?: string;
  slug: string;
  name: string;
  description: string;
  type?: CommunityChannelType;
  isArchived?: boolean;
  sortOrder?: number;
  lastMessageAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ReconstituteCommunityChannelProps = Required<CommunityChannelProps>;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 50;
const MAX_NAME_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 280;

/**
 * Domain entity representing a topic-based community chat channel.
 *
 * Encapsulates channel metadata, archive lifecycle, and role-based posting rules.
 */
export class CommunityChannel {
  private constructor(
    private readonly props: {
      id: string;
      slug: string;
      name: string;
      description: string;
      type: CommunityChannelType;
      isArchived: boolean;
      sortOrder: number;
      lastMessageAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: CommunityChannelProps): CommunityChannel {
    const slug = props.slug?.trim().toLowerCase() ?? "";
    const name = props.name?.trim() ?? "";
    const description = props.description?.trim() ?? "";

    if (!slug || slug.length > MAX_SLUG_LENGTH || !SLUG_REGEX.test(slug)) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (!name || name.length < 2 || name.length > MAX_NAME_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const now = props.createdAt ?? new Date();

    return new CommunityChannel({
      id: props.id ?? crypto.randomUUID(),
      slug,
      name,
      description,
      type: props.type ?? CommunityChannelType.PUBLIC,
      isArchived: props.isArchived ?? false,
      sortOrder: props.sortOrder ?? 0,
      lastMessageAt: props.lastMessageAt ?? null,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
    });
  }

  static reconstitute(props: ReconstituteCommunityChannelProps): CommunityChannel {
    return new CommunityChannel({ ...props });
  }

  /**
   * Validates whether a user with the given role can post in this channel.
   */
  public assertCanPost(role: string): void {
    if (this.props.isArchived) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_ARCHIVED);
    }

    if (
      this.props.type === CommunityChannelType.ANNOUNCEMENT &&
      role !== "ADMIN"
    ) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_READ_ONLY);
    }
  }

  public isReadOnlyForRole(role: string): boolean {
    if (this.props.isArchived) {
      return true;
    }
    return this.props.type === CommunityChannelType.ANNOUNCEMENT && role !== "ADMIN";
  }

  public updateDetails(updates: {
    name?: string;
    description?: string;
    type?: CommunityChannelType;
    isArchived?: boolean;
    sortOrder?: number;
  }): void {
    if (updates.name !== undefined) {
      const name = updates.name.trim();
      if (!name || name.length < 2 || name.length > MAX_NAME_LENGTH) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.name = name;
    }

    if (updates.description !== undefined) {
      const description = updates.description.trim();
      if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.description = description;
    }

    if (updates.type !== undefined) {
      this.props.type = updates.type;
    }

    if (updates.isArchived !== undefined) {
      this.props.isArchived = updates.isArchived;
    }

    if (updates.sortOrder !== undefined) {
      this.props.sortOrder = updates.sortOrder;
    }

    this.props.updatedAt = new Date();
  }

  get id(): string { return this.props.id; }
  get slug(): string { return this.props.slug; }
  get name(): string { return this.props.name; }
  get description(): string { return this.props.description; }
  get type(): CommunityChannelType { return this.props.type; }
  get isArchived(): boolean { return this.props.isArchived; }
  get sortOrder(): number { return this.props.sortOrder; }
  get lastMessageAt(): Date | null { return this.props.lastMessageAt; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
