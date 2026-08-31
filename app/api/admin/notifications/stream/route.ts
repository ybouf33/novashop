import { addNotificationListener } from '@/lib/admin/notifications-stream';

export const dynamic = 'force-dynamic';

export async function GET() {
  let cleanup: (() => void) | undefined;
  let heartbeat: NodeJS.Timeout | undefined;
  let isClosed = false;

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const listener = (data: any) => {
        if (isClosed) return;
        try {
          const message = `data: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(message));
        } catch (err) {
          isClosed = true;
          if (cleanup) cleanup();
          if (heartbeat) clearInterval(heartbeat);
        }
      };

      cleanup = addNotificationListener(listener);

      // Keep connection alive with heartbeat
      heartbeat = setInterval(() => {
        if (isClosed) {
          if (heartbeat) clearInterval(heartbeat);
          return;
        }
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch (err) {
          isClosed = true;
          if (cleanup) cleanup();
          if (heartbeat) clearInterval(heartbeat);
        }
      }, 30000);
    },
    cancel() {
      isClosed = true;
      if (cleanup) cleanup();
      if (heartbeat) clearInterval(heartbeat);
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
