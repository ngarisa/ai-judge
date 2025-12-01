import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getQueues } from '../api/queues';
import Card from '../components/Card';

export default function QueuesPage() {
  const navigate = useNavigate();
  const { data: queues = [], isLoading } = useQuery({
    queryKey: ['queues'],
    queryFn: getQueues,
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  if (queues.length === 0) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <Card className="p-6 text-center text-gray-500">
          No queues found. Upload submissions to create queues.
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Queues</h2>
      <Card className="overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Queue ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Submissions
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {queues.map(queue => (
              <tr key={queue.queueId} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {queue.queueId}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {queue.submissionCount}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => navigate(`/queues/${queue.queueId}`)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    View Details →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

