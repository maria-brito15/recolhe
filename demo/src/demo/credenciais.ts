export interface ConfigCredenciais {
  credentials: unknown;
  authorize(
    credenciais: Record<string, unknown>,
    request: Request,
  ): Promise<import("next-auth").User | null>;
}

export default function Credentials(config: ConfigCredenciais): ConfigCredenciais {
  return config;
}
