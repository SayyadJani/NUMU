import { apiClient } from '@/lib/api/api-client';

export interface DailyChallengeResponse {
  id?: string;
  date?: string;
  problem: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
    acceptanceRate?: number;
    topics?: { topic: { id: string; name: string; slug: string } }[];
  };
  xpBonus: number;
  instructions?: string;
  isSolved: boolean;
}

export interface CuratedPracticeItem {
  id: string;
  orderIndex: number;
  isPinned: boolean;
  problem: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
    acceptanceRate?: number;
    topics?: { topic: { id: string; name: string; slug: string } }[];
  };
  isSolved: boolean;
}

export class PracticeService {
  async getDailyChallenge(): Promise<DailyChallengeResponse | null> {
    try {
      return await apiClient.get<DailyChallengeResponse>('/practice/dsa/daily-challenge');
    } catch {
      return null;
    }
  }

  async getCuratedPractice(): Promise<CuratedPracticeItem[]> {
    try {
      const data = await apiClient.get<CuratedPracticeItem[]>('/practice/dsa/curated');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  async getDevelopmentTracks(): Promise<any[]> {
    try {
      const data = await apiClient.get<any[]>('/practice/development/tracks');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  async getSystemDesignTopics(): Promise<any[]> {
    try {
      const data = await apiClient.get<any[]>('/practice/system-design/topics');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  async getCoreSubjects(): Promise<any[]> {
    try {
      const data = await apiClient.get<any[]>('/practice/core/subjects');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  // ─── Admin Core CS Content Management (/admin/practice/core/*) ──────────────

  async createCoreSubject(data: {
    slug: string;
    type: 'DBMS' | 'OS' | 'CN' | 'OOPS';
    title: string;
    description?: string;
    icon?: string;
    order?: number;
  }): Promise<any> {
    return apiClient.post('/admin/practice/core/subjects', data);
  }

  async updateCoreSubject(
    id: string,
    data: { title?: string; description?: string; icon?: string; order?: number },
  ): Promise<any> {
    return apiClient.put(`/admin/practice/core/subjects/${id}`, data);
  }

  async deleteCoreSubject(id: string): Promise<any> {
    return apiClient.delete(`/admin/practice/core/subjects/${id}`);
  }

  async createCoreTopic(data: {
    subjectId: string;
    slug: string;
    title: string;
    order?: number;
  }): Promise<any> {
    return apiClient.post('/admin/practice/core/topics', data);
  }

  async updateCoreTopic(
    id: string,
    data: { title?: string; slug?: string; subjectId?: string; order?: number },
  ): Promise<any> {
    return apiClient.put(`/admin/practice/core/topics/${id}`, data);
  }

  async deleteCoreTopic(id: string): Promise<any> {
    return apiClient.delete(`/admin/practice/core/topics/${id}`);
  }

  async createCoreQuestion(data: {
    topicId: string;
    title: string;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
    explanation?: string;
    order?: number;
  }): Promise<any> {
    return apiClient.post('/admin/practice/core/questions', data);
  }

  async updateCoreQuestion(
    id: string,
    data: {
      topicId?: string;
      title?: string;
      difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
      explanation?: string;
      order?: number;
    },
  ): Promise<any> {
    return apiClient.put(`/admin/practice/core/questions/${id}`, data);
  }

  async deleteCoreQuestion(id: string): Promise<any> {
    return apiClient.delete(`/admin/practice/core/questions/${id}`);
  }

  async seedCoreCurriculum(): Promise<any[]> {
    return apiClient.post('/admin/practice/core/seed', {});
  }

  async recordPracticeEvent(payload: {
    eventType: string;
    featureType: string;
    entityId: string;
    topicId?: string;
    xpAmount?: number;
    metadata?: Record<string, unknown>;
    idempotencyKey?: string;
  }): Promise<any> {
    try {
      return await apiClient.post('/practice/events', payload);
    } catch {
      return null;
    }
  }

  async getPracticeCompletions(): Promise<{
    coreCompletedIds: string[];
    systemDesignCompletedIds: string[];
    devCompletedIds: string[];
  }> {
    try {
      const res = await apiClient.get<any>('/practice/events/me');
      return {
        coreCompletedIds: Array.isArray(res?.coreCompletedIds) ? res.coreCompletedIds : [],
        systemDesignCompletedIds: Array.isArray(res?.systemDesignCompletedIds)
          ? res.systemDesignCompletedIds
          : [],
        devCompletedIds: Array.isArray(res?.devCompletedIds) ? res.devCompletedIds : [],
      };
    } catch {
      return { coreCompletedIds: [], systemDesignCompletedIds: [], devCompletedIds: [] };
    }
  }
}

export const practiceService = new PracticeService();

