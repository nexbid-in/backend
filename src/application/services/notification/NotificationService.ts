import { Notification } from "../../../domain/entities/notification/Notification";
import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import { ILogger } from "../../interface/services/ILogger";
import { INotificationChannel } from "../../interface/services/INotificationChannel";
import { INotificationDeduplicator } from "../../interface/services/INotificationDeduplicator";
import {
  INotificationService,
  NotifyGlobalInput,
  NotifyUserInput,
} from "../../interface/services/INotificationService";
import { NotificationResponseDTO } from "../../dto/notification/NotificationDTOs";
import { NotificationDTOMapper } from "../../mapper/notification/NotificationDTOMapper";

/**
 * Orchestrates notification deduplication, persistence, and multi-channel delivery.
 *
 * Failures during notification dispatch are logged and isolated so they never
 * interrupt critical trading, payment settlement, or background cron workflows.
 */
export class NotificationService implements INotificationService {
  constructor(
    private readonly _notificationRepo: INotificationRepository,
    private readonly _channels: INotificationChannel[],
    private readonly _deduplicator: INotificationDeduplicator,
    private readonly _logger: ILogger
  ) {}

  async notifyUser(
    input: NotifyUserInput
  ): Promise<NotificationResponseDTO | null> {
    try {
      if (input.dedupKey) {
        const acquired = await this._deduplicator.acquire(input.dedupKey);
        if (!acquired) {
          this._logger.info(
            { dedupKey: input.dedupKey, userId: input.userId },
            "Skipped duplicate user notification"
          );
          return null;
        }
      }

      const entity = Notification.create({
        userId: input.userId,
        isGlobal: false,
        type: input.type,
        severity: input.severity,
        title: input.title,
        message: input.message,
        metadata: input.metadata ?? null,
        dedupKey: input.dedupKey ?? null,
      });

      const saved = await this._notificationRepo.save(entity);
      const dto = NotificationDTOMapper.fromEntity(saved);

      await this.dispatchToUserChannels(input.userId, dto);
      return dto;
    } catch (error) {
      this._logger.error(
        { error, userId: input.userId, type: input.type },
        "Failed to persist or dispatch user notification"
      );
      return null;
    }
  }

  async notifyUsers(inputs: NotifyUserInput[]): Promise<void> {
    if (inputs.length === 0) {
      return;
    }

    try {
      const entities: Notification[] = [];

      for (const input of inputs) {
        if (input.dedupKey) {
          const acquired = await this._deduplicator.acquire(input.dedupKey);
          if (!acquired) {
            continue;
          }
        }

        entities.push(
          Notification.create({
            userId: input.userId,
            isGlobal: false,
            type: input.type,
            severity: input.severity,
            title: input.title,
            message: input.message,
            metadata: input.metadata ?? null,
            dedupKey: input.dedupKey ?? null,
          })
        );
      }

      if (entities.length === 0) {
        return;
      }

      const saved = await this._notificationRepo.saveMany(entities);

      await Promise.allSettled(
        saved.map((entity) => {
          if (!entity.userId) return Promise.resolve();
          return this.dispatchToUserChannels(
            entity.userId,
            NotificationDTOMapper.fromEntity(entity)
          );
        })
      );
    } catch (error) {
      this._logger.error(
        { error, count: inputs.length },
        "Failed to persist or dispatch batch user notifications"
      );
    }
  }

  async notifyAllUsers(
    input: NotifyGlobalInput
  ): Promise<NotificationResponseDTO | null> {
    try {
      if (input.dedupKey) {
        const acquired = await this._deduplicator.acquire(input.dedupKey);
        if (!acquired) {
          this._logger.info(
            { dedupKey: input.dedupKey },
            "Skipped duplicate global notification"
          );
          return null;
        }
      }

      const entity = Notification.create({
        userId: null,
        isGlobal: true,
        type: input.type,
        severity: input.severity,
        title: input.title,
        message: input.message,
        metadata: input.metadata ?? null,
        dedupKey: input.dedupKey ?? null,
      });

      const saved = await this._notificationRepo.save(entity);
      const dto = NotificationDTOMapper.fromEntity(saved);

      await this.dispatchBroadcastChannels(dto);
      return dto;
    } catch (error) {
      this._logger.error(
        { error, type: input.type },
        "Failed to persist or broadcast global notification"
      );
      return null;
    }
  }

  private async dispatchToUserChannels(
    userId: string,
    dto: NotificationResponseDTO
  ): Promise<void> {
    await this.dispatchChannels(
      (channel) => channel.sendToUser(userId, dto),
      { userId, notificationId: dto.id },
      "Notification channel delivery failed for user"
    );
  }

  private async dispatchBroadcastChannels(
    dto: NotificationResponseDTO
  ): Promise<void> {
    await this.dispatchChannels(
      (channel) => channel.broadcastToAll(dto),
      { notificationId: dto.id },
      "Notification channel broadcast failed"
    );
  }

  private async dispatchChannels(
    send: (channel: INotificationChannel) => Promise<void>,
    logContext: Record<string, unknown>,
    failureMessage: string
  ): Promise<void> {
    const results = await Promise.allSettled(
      this._channels.map((channel) => send(channel))
    );

    for (const result of results) {
      if (result.status === "rejected") {
        this._logger.warn(
          { error: result.reason, ...logContext },
          failureMessage
        );
      }
    }
  }
}
