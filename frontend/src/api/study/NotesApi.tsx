import type { FileNode} from "../../Pages/study/notesPage/components/NoteBrowser";
// const NOTES_API_URL: string = 'http://localhost:3000/api/study/notes';
const NOTES_API_URL: string = '/api/study/notes';

async function getErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const error = await response.json() as { message?: string | string[] };
    if (error.message) {
      return Array.isArray(error.message) ? error.message.join(', ') : error.message;
    }
  } catch {
  }
  return fallback;
}

export type NoteUpdate = {
  type: FileNode['type'];
  name?: string;
  content?: string;
  parentId?: string | null;
};

export type NoteCreate = {
  name: string;
  type: FileNode['type'];
  parentId: string | null;
};

export async function getNotes(userTagId: string): Promise<FileNode[]> {
  const response = await fetch(NOTES_API_URL, {
    headers: { 'x-user-tag': userTagId },
  });
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, `Failed to load notes (${response.status})`));
  }
  return await response.json() as Promise<FileNode[]>;
}

export async function updateNote(
  id: string,
  userTagId: string,
  body: NoteUpdate,
): Promise<FileNode> {
  const response = await fetch(`${NOTES_API_URL}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      'x-user-tag': userTagId,
    },
  });
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, `Failed to update note (${response.status})`));
  }
  return await response.json() as Promise<FileNode>;
}

export async function createNote(input: NoteCreate, userTagId: string): Promise<FileNode> {
  const response = await fetch(NOTES_API_URL, {
    method: 'POST',
    body: JSON.stringify({
      ...input,
      content: input.type === 'note' ? `# ${input.name}\n\nStart writing here...` : undefined,
    }),
    headers: {
      'Content-Type': 'application/json',
      'x-user-tag': userTagId,
    },
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, `Failed to create ${input.type} (${response.status})`),
    );
  }
  return await response.json() as Promise<FileNode>;
}

export async function deleteNote(node: Pick<FileNode, 'id' | 'type'>, userTagId: string): Promise<void> {
  const response = await fetch(
    `${NOTES_API_URL}/${encodeURIComponent(node.id)}?type=${node.type}`,
    { method: 'DELETE', headers: { 'x-user-tag': userTagId } },
  );
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, `Failed to delete ${node.type} (${response.status})`));
  }
}
