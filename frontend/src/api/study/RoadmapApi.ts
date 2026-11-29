export type RoadmapNote = {
  name: string;
  content: string;
};

export type StudyRoadmap = {
  id: string;
  goal: string;
  title: string;
  overview: string;
  estimatedDuration: string;
  steps: {
    title: string;
    objective: string;
    estimatedDuration: string;
    tasks: string[];
  }[];
  createdAt: string;
};

export type RoadmapSummary = Pick<
  StudyRoadmap,
  'id' | 'goal' | 'title' | 'estimatedDuration' | 'createdAt'
>;

export type RoadmapContent = Pick<
  StudyRoadmap,
  'goal' | 'title' | 'overview' | 'estimatedDuration' | 'steps'
>;

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Roadmap request failed (${response.status})`;
    try {
      const error = await response.json() as { message?: string | string[] };
      if (error.message) {
        message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
      }
    } catch {
    }
    throw new Error(message);
  }

  return await response.json() as T;
}

export function getRoadmaps(): Promise<RoadmapSummary[]> {
  return request<RoadmapSummary[]>('/api/study/roadmaps');
}

export function getRoadmap(id: string): Promise<StudyRoadmap> {
  return request<StudyRoadmap>(`/api/study/roadmaps/${encodeURIComponent(id)}`);
}

export function createCustomRoadmap(content: RoadmapContent): Promise<StudyRoadmap> {
  return request<StudyRoadmap>('/api/study/roadmaps/custom', {
    method: 'POST',
    body: JSON.stringify(content),
  });
}

export function updateRoadmap(id: string, content: RoadmapContent): Promise<StudyRoadmap> {
  return request<StudyRoadmap>(`/api/study/roadmaps/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(content),
  });
}

type GenerateRoadmapResponse =
  | { success: true; roadmap: StudyRoadmap }
  | { success: false; message: string };

export async function generateStudyRoadmap(
  goal: string,
  notes: RoadmapNote[],
): Promise<StudyRoadmap> {
  const result = await request<GenerateRoadmapResponse>('/api/study/roadmaps', {
    method: 'POST',
    body: JSON.stringify({ goal, notes }),
  });
  if (!result.success) throw new Error(result.message);
  return result.roadmap;
}

export function deleteRoadmap(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/api/study/roadmaps/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
