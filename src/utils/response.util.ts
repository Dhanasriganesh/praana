import { ApiResponse, PaginatedResponse, PaginationMeta } from '../types';

/**
 * Standardized API Response Utility
 * Creates consistent response format across all endpoints
 */

/**
 * Create a standardized API response
 * @param success - Indicates if the request was successful
 * @param message - Response message
 * @param data - Response data (optional)
 * @param errors - Error details (optional)
 * @returns Formatted response object
 */
export const createResponse = <T = any>(
  success: boolean,
  message: string,
  data: T | null = null,
  errors: any = null
): ApiResponse<T> => {
  const response: ApiResponse<T> = {
    success,
    message,
    timestamp: new Date().toISOString()
  };

  if (data !== null) {
    response.data = data;
  }

  if (errors !== null) {
    response.errors = errors;
  }

  return response;
};

/**
 * Create a paginated response
 * @param success - Indicates if the request was successful
 * @param message - Response message
 * @param data - Array of items
 * @param pagination - Pagination metadata
 * @returns Formatted paginated response
 */
export const createPaginatedResponse = <T = any>(
  success: boolean,
  message: string,
  data: T[],
  pagination: PaginationMeta
): PaginatedResponse<T> => {
  return {
    success,
    message,
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages: Math.ceil(pagination.total / pagination.limit)
    },
    timestamp: new Date().toISOString()
  };
};








