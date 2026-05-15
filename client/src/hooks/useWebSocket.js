import { useEffect, useRef } from 'react';
import useProjectStore from '../store/projectStore';
import toast from 'react-hot-toast';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

const useWebSocket = (projectId) => {
  const ws = useRef(null);
  const { addTask, updateTask, removeTask } = useProjectStore();

  useEffect(() => {
    if (!projectId) return;

    ws.current = new WebSocket(`${WS_URL}/?projectId=${projectId}`);

    ws.current.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      switch (msg.type) {
        case 'task_created':
          addTask(msg.task);
          toast('New task added by collaborator');
          break;
        case 'task_updated':
          updateTask(msg.task);
          toast('Task updated by collaborator');
          break;
        case 'task_deleted':
          removeTask(msg.taskId);
          toast('Task deleted by collaborator');
          break;
        case 'retry_attempted':
          toast(`Retry attempted on task`);
          break;
        default:
          break;
      }
    };

    ws.current.onerror = () => toast.error('WebSocket error');

    return () => ws.current?.close();
  }, [projectId]);
};

export default useWebSocket;