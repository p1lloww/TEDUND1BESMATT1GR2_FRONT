export interface ApiFieldError {
  /** Ausente quando o erro vale para a requisição inteira, e não para um campo. */
  field?: string;
  message: string;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  fields?: ApiFieldError[];
}

export function getFieldErrors(apiError: ApiError | null | undefined, field: string): string[] {
  return (
    apiError?.fields
      ?.filter((fieldError) => fieldError.field === field)
      .map((fieldError) => fieldError.message) ?? []
  );
}

/** Erros que não pertencem a nenhum campo, para exibir no topo do formulário. */
export function getGeneralErrors(apiError: ApiError | null | undefined): string[] {
  return (
    apiError?.fields
      ?.filter((fieldError) => !fieldError.field)
      .map((fieldError) => fieldError.message) ?? []
  );
}
