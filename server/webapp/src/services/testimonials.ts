/**
 * Testimonials service for MIKANDA.
 * Handles fetching, creating, updating and deleting testimonials.
 */

import api from './api';

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  avatar?: string | null;
  rating: number;
  is_active: boolean;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface TestimonialCreate {
  name: string;
  role: string;
  quote: string;
  avatar?: File | null;
  rating?: number;
  is_active?: boolean;
  order?: number;
}

export interface TestimonialUpdate extends Partial<TestimonialCreate> {}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

const testimonialService = {
  /**
   * Get all active testimonials (public)
   */
  async getAll(): Promise<Testimonial[]> {
    const response = await api.get<PaginatedResponse<Testimonial>>('/settings/testimonials/');
    return response.data.results;
  },

  /**
   * Get a single testimonial by ID
   */
  async getById(id: string): Promise<Testimonial> {
    const response = await api.get<Testimonial>(`/settings/testimonials/${id}/`);
    return response.data;
  },

  /**
   * Create a new testimonial (admin only)
   */
  async create(data: TestimonialCreate): Promise<Testimonial> {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('role', data.role);
    formData.append('quote', data.quote);
    if (data.rating !== undefined) formData.append('rating', String(data.rating));
    if (data.is_active !== undefined) formData.append('is_active', String(data.is_active));
    if (data.order !== undefined) formData.append('order', String(data.order));
    if (data.avatar) formData.append('avatar', data.avatar);

    const response = await api.post<Testimonial>('/settings/testimonials/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Update an existing testimonial (admin only)
   */
  async update(id: string, data: TestimonialUpdate): Promise<Testimonial> {
    const formData = new FormData();
    if (data.name !== undefined) formData.append('name', data.name);
    if (data.role !== undefined) formData.append('role', data.role);
    if (data.quote !== undefined) formData.append('quote', data.quote);
    if (data.rating !== undefined) formData.append('rating', String(data.rating));
    if (data.is_active !== undefined) formData.append('is_active', String(data.is_active));
    if (data.order !== undefined) formData.append('order', String(data.order));
    if (data.avatar) formData.append('avatar', data.avatar);

    const response = await api.patch<Testimonial>(`/settings/testimonials/${id}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Delete a testimonial (admin only)
   */
  async delete(id: string): Promise<void> {
    await api.delete(`/settings/testimonials/${id}/`);
  },
};

export default testimonialService;
