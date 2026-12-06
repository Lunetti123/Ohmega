import { useState } from 'react';
import { createComment } from './api';

interface Params {
  id: string;
  profile: { id: string; name: string };
  reload: () => Promise<void>;
}

/** O campo de novo comentário: guarda o texto e envia. A lista chega pelo tempo real e pela recarga. */
export function useComentariosProjeto({ id, profile, reload }: Params) {
  const [commentText, setCommentText] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    setSavingComment(true);
    try {
      await createComment({
        project_id: id,
        user_id: profile.id,
        user_name: profile.name,
        content: commentText.trim(),
      });
      setCommentText('');
      reload();
    } finally {
      setSavingComment(false);
    }
  };

  return { commentText, setCommentText, savingComment, handleComment };
}
