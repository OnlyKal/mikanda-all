import api from './api';

// Types
export interface BusinessCategory {
  id: number;
  name: string;
  display_name: string;
  slug: string;
  icon: string;
  description: string;
  is_active: boolean;
  order: number;
  businesses_count: number;
}

export interface PostMedia {
  id: number;
  file: string;
  file_url: string;
  media_type: 'image' | 'video' | 'pdf';
  caption: string;
  order: number;
  created_at: string;
}

export interface BusinessPost {
  id: number;
  business: number;
  business_name: string;
  title: string;
  description: string;
  is_active: boolean;
  views_count: number;
  media_files: PostMedia[];
  media_count: number;
  created_at: string;
  updated_at: string;
}

export interface BusinessListItem {
  id: number;
  name: string;
  slug: string;
  logo: string | null;
  logo_url: string | null;
  category: number | null;
  category_name: string | null;
  category_slug: string | null;
  short_description: string;
  city: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  is_featured: boolean;
  views_count: number;
  posts_count: number;
  owner_name: string;
  created_at: string;
}

export interface BusinessDetail extends BusinessListItem {
  description: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  twitter: string;
  owner: number;
  is_owner: boolean;
  posts: BusinessPost[];
  updated_at: string;
}

export interface BusinessCreateData {
  name: string;
  logo?: File;
  category?: number;
  description: string;
  short_description?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
}

export interface PostCreateData {
  title: string;
  description: string;
}

// Services
export const directoryService = {
  // Categories
  getCategories: async (): Promise<BusinessCategory[]> => {
    const response = await api.get('/directory/categories/');
    // Handle paginated response
    return response.data.results || response.data;
  },

  getCategoryBySlug: async (slug: string): Promise<BusinessCategory> => {
    const response = await api.get(`/directory/categories/${slug}/`);
    return response.data;
  },

  // Businesses
  getBusinesses: async (params?: {
    category_slug?: string;
    search?: string;
    city?: string;
    is_featured?: boolean;
    ordering?: string;
  }): Promise<BusinessListItem[]> => {
    const response = await api.get('/directory/businesses/', { params });
    // Handle paginated response
    return response.data.results || response.data;
  },

  getBusinessBySlug: async (slug: string): Promise<BusinessDetail> => {
    const response = await api.get(`/directory/businesses/${slug}/`);
    return response.data;
  },

  getMyBusinesses: async (): Promise<BusinessListItem[]> => {
    const response = await api.get('/directory/businesses/my_businesses/');
    return response.data;
  },

  createBusiness: async (data: BusinessCreateData): Promise<BusinessDetail> => {
    const formData = new FormData();
    
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (value instanceof File) {
          formData.append(key, value);
        } else {
          formData.append(key, String(value));
        }
      }
    });

    const response = await api.post('/directory/businesses/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  updateBusiness: async (slug: string, data: Partial<BusinessCreateData>): Promise<BusinessDetail> => {
    const formData = new FormData();
    
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (value instanceof File) {
          formData.append(key, value);
        } else if (value === '') {
          formData.append(key, '');
        } else {
          formData.append(key, String(value));
        }
      }
    });

    const response = await api.patch(`/directory/businesses/${slug}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  deleteBusiness: async (slug: string): Promise<void> => {
    await api.delete(`/directory/businesses/${slug}/`);
  },

  // Posts
  getPosts: async (params?: {
    business_slug?: string;
    search?: string;
  }): Promise<BusinessPost[]> => {
    const response = await api.get('/directory/posts/', { params });
    // Handle paginated response
    return response.data.results || response.data;
  },

  getPost: async (id: number): Promise<BusinessPost> => {
    const response = await api.get(`/directory/posts/${id}/`);
    return response.data;
  },

  createPost: async (businessSlug: string, data: PostCreateData): Promise<BusinessPost> => {
    const response = await api.post(`/directory/businesses/${businessSlug}/create_post/`, data);
    return response.data;
  },

  updatePost: async (id: number, data: Partial<PostCreateData>): Promise<BusinessPost> => {
    const response = await api.patch(`/directory/posts/${id}/`, data);
    return response.data;
  },

  deletePost: async (id: number): Promise<void> => {
    await api.delete(`/directory/posts/${id}/`);
  },

  // Post Views
  recordPostView: async (postId: number): Promise<{ views_count: number }> => {
    const response = await api.post(`/directory/posts/${postId}/record_view/`);
    return response.data;
  },

  // Post Media
  addMediaToPost: async (postId: number, file: File, caption?: string): Promise<PostMedia> => {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) {
      formData.append('caption', caption);
    }

    const response = await api.post(`/directory/posts/${postId}/add_media/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  removeMediaFromPost: async (postId: number, mediaId: number): Promise<void> => {
    await api.delete(`/directory/posts/${postId}/remove_media/`, {
      data: { media_id: mediaId }
    });
  }
};

export default directoryService;
