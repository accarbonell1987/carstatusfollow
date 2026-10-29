/** The models Corehub picked for every shop; null keeps the server's default. */
export interface PlatformAiModelChoice {
  reception: string | null;
  summary: string | null;
}

export interface PlatformAiModelRepository {
  find(): Promise<PlatformAiModelChoice>;
  save(choice: PlatformAiModelChoice): Promise<PlatformAiModelChoice>;
}
