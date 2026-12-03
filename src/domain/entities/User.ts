import { Email } from "../value-objects/Email";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/ErrorCodes";

export type UserProps = {
  id: string;
  email: Email;
  firstName: string;
  lastName?: string | null;

  password?: string | null;
  role?: string;
  mobile?: string | null;
  profileImage?: string | null;
  googleId?: string | null;

  isBlocked?: boolean;

  createdAt?: Date;
  lastActiveAt?: Date | null;
};

type UserState = {
  id: string;
  email: Email;
  firstName: string;
  lastName: string;
  password: string | null;
  role: string;
  mobile: string | null;
  profileImage: string | null;
  googleId: string | null;
  isBlocked: boolean;
  createdAt: Date;
  lastActiveAt: Date | null;
};

/**
 * User aggregate root representing an authenticated platform trader or administrative operator.
 */
export class User {
  private constructor(private readonly props: UserState) { }

  static create(props: UserProps): User {
    if (!props.id) throw new AppError(ErrorCodes.VALIDATION_FAILED);
    if (!props.email) throw new AppError(ErrorCodes.VALIDATION_FAILED);
    if (!props.firstName) throw new AppError(ErrorCodes.VALIDATION_FAILED);

    return new User({
      id: props.id,
      email: props.email,
      firstName: props.firstName,
      lastName: props.lastName ?? "",
      password: props.password ?? null,
      role: props.role ?? "USER",
      mobile: props.mobile ?? null,
      profileImage: props.profileImage ?? null,
      googleId: props.googleId ?? null,
      isBlocked: props.isBlocked ?? false,
      createdAt: props.createdAt ?? new Date(),
      lastActiveAt: props.lastActiveAt ?? null,
    });
  }



  get id(): string {
    return this.props.id;
  }

  get email(): Email {
    return this.props.email;
  }

  get mobile(): string | null {
    return this.props.mobile;
  }

  get firstName(): string {
    return this.props.firstName;
  }

  get lastName(): string {
    return this.props.lastName;
  }

  get googleId(): string | null {
    return this.props.googleId;
  }

  public linkGoogleAccount(googleId: string, profileImage?: string | null): void {
    if (!this.props.googleId) {
      this.props.googleId = googleId;
    }
    
    if (!this.props.profileImage && profileImage) {
      this.props.profileImage = profileImage;
    }
  }

  public updateProfile(params: {
    firstName?: string;
    lastName?: string;
    mobile?: string | null;
    profileImage?: string | null;
  }): void {
    if (params.firstName !== undefined && params.firstName.trim() !== "") {
      this.props.firstName = params.firstName.trim();
    }
    if (params.lastName !== undefined) {
      this.props.lastName = params.lastName.trim();
    }
    if (params.mobile !== undefined) {
      this.props.mobile = params.mobile ? params.mobile.trim() : null;
    }
    if (params.profileImage !== undefined) {
      this.props.profileImage = params.profileImage;
    }
  }

  get password(): string | null {
    return this.props.password;
  }

  public updatePassword(newPasswordHash: string): void {
    this.props.password = newPasswordHash;
  }

  get profileImage(): string | null {
    return this.props.profileImage;
  }

  get isBlocked(): boolean {
    return this.props.isBlocked;
  }

  public block(): void {
    this.props.isBlocked = true;
  }

  public unblock(): void {
    this.props.isBlocked = false;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get lastActiveAt(): Date | null {
    return this.props.lastActiveAt;
  }

  public markAsActive(): void {
    this.props.lastActiveAt = new Date();
  }

  get role(): string {
    return this.props.role;
  }

}
