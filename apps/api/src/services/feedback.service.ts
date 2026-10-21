import type { AuthContext } from '../domain/auth.js';
import {
  feedbackPhotoKey,
  type Feedback,
  type FeedbackAuthor,
  type FeedbackInput,
  type FeedbackStatus,
} from '../domain/feedback.js';
import type { PhotoUpload } from '../domain/photo.js';
import type { PortalContext } from '../domain/portal.js';
import { NotFoundError } from '../errors.js';
import { feedbackMessage, type Mailer } from '../mail/index.js';
import type { AuthRepository } from '../repositories/auth/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { FeedbackListFilter, FeedbackRepository } from '../repositories/feedback/index.js';
import type { PhotoStorage } from '../storage/index.js';

import { PhotoFiles } from './photo-files.js';

export interface FeedbackServiceDependencies {
  staff: Pick<AuthRepository, 'getProfile'>;
  customers: Pick<CustomerRepository, 'findById'>;
  storage: PhotoStorage;
  mailer: Mailer;
}

export interface FeedbackServiceOptions {
  /** Who reads the comments; without it they are only stored. */
  recipient: string | null;
  /** The deployed version, saved with each comment so a report points at a release. */
  appVersion: string | null;
}

/** A comment as Corehub's backoffice shows it, with a fresh link to its screenshot. */
export type FeedbackView = Feedback & { photoUrl: string | null };

/**
 * Takes comments from staff and customers alike, stores them with who wrote them and where,
 * and emails each one. The email is a courtesy: a failure is logged, never the author's problem.
 */
export class FeedbackService {
  private readonly files: PhotoFiles;

  constructor(
    private readonly repository: FeedbackRepository,
    private readonly dependencies: FeedbackServiceDependencies,
    private readonly options: FeedbackServiceOptions
  ) {
    this.files = new PhotoFiles(dependencies.storage);
  }

  async submitFromStaff(
    auth: AuthContext,
    input: FeedbackInput,
    photo: PhotoUpload | null
  ): Promise<Feedback> {
    const profile = await this.dependencies.staff.getProfile(auth.userId, auth.shopId);
    if (!profile) {
      throw new NotFoundError('User', auth.userId);
    }
    return this.submit(
      auth.shopId,
      {
        kind: 'staff',
        id: auth.userId,
        name: profile.user.name,
        email: profile.user.email,
        role: auth.role,
      },
      input,
      photo
    );
  }

  async submitFromCustomer(
    portal: PortalContext,
    input: FeedbackInput,
    photo: PhotoUpload | null
  ): Promise<Feedback> {
    const customer = await this.dependencies.customers.findById(portal.shopId, portal.customerId);
    if (!customer) {
      throw new NotFoundError('Customer', portal.customerId);
    }
    return this.submit(
      portal.shopId,
      {
        kind: 'customer',
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: null,
      },
      input,
      photo
    );
  }

  async list(filter: FeedbackListFilter): Promise<FeedbackView[]> {
    const entries = await this.repository.list(filter);
    return Promise.all(entries.map((entry) => this.withPhotoUrl(entry)));
  }

  async setStatus(id: string, status: FeedbackStatus): Promise<FeedbackView> {
    const updated = await this.repository.setStatus(id, status);
    if (!updated) {
      throw new NotFoundError('Feedback', id);
    }
    return this.withPhotoUrl(updated);
  }

  private async submit(
    shopId: string,
    author: FeedbackAuthor,
    input: FeedbackInput,
    photo: PhotoUpload | null
  ): Promise<Feedback> {
    const id = this.files.newId();
    let photoKey: string | null = null;
    if (photo) {
      this.files.assertAcceptable(photo);
      photoKey = feedbackPhotoKey(shopId, id, photo.contentType);
      await this.dependencies.storage.put(photoKey, photo.body, photo.contentType);
    }

    let feedback: Feedback;
    try {
      feedback = await this.repository.create({
        ...input,
        id,
        shopId,
        author,
        appVersion: this.options.appVersion,
        photoKey,
      });
    } catch (error) {
      // A screenshot without its comment is a file nobody would ever find.
      if (photoKey) {
        await this.dependencies.storage.remove([photoKey]);
      }
      throw error;
    }
    await this.notify(feedback);
    return feedback;
  }

  private async notify(feedback: Feedback): Promise<void> {
    if (!this.options.recipient) {
      return;
    }
    try {
      await this.dependencies.mailer.send(feedbackMessage(this.options.recipient, feedback));
    } catch (error) {
      console.warn(`Feedback ${feedback.id} was saved but its email failed`, error);
    }
  }

  private async withPhotoUrl(feedback: Feedback): Promise<FeedbackView> {
    return {
      ...feedback,
      photoUrl: feedback.photoKey ? await this.files.urlFor(feedback.photoKey) : null,
    };
  }
}
