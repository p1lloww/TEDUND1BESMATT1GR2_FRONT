export interface ApiFieldError {
  field: string;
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

export function getFieldErrors(
  apiError: ApiError | null | undefined,
  field: string,
): string[] {
  return (
    apiError?.fields
      ?.filter((fieldError) => fieldError.field === field)
      .map((fieldError) => fieldError.message) ?? []
  );
}