import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getQueueQuestions,
  assignJudgesToQuestion,
  runEvaluations,
  RunEvaluationsResponse,
} from '../api/queues';
import { getJudges } from '../api/judges';
import Button from '../components/Button';
import Card from '../components/Card';
import MultiSelect from '../components/MultiSelect';

export default function QueueDetailPage() {
  const { queueId } = useParams<{ queueId: string }>();
  const navigate = useNavigate();
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const [runResult, setRunResult] = useState<RunEvaluationsResponse | null>(null);

  const queryClient = useQueryClient();

  const { data: questions = [], isLoading: questionsLoading } = useQuery({
    queryKey: ['queue-questions', queueId],
    queryFn: () => getQueueQuestions(queueId!),
    enabled: !!queueId,
  });

  const { data: judges = [] } = useQuery({
    queryKey: ['judges'],
    queryFn: getJudges,
  });

  const assignMutation = useMutation({
    mutationFn: ({ questionId, judgeIds }: { questionId: string; judgeIds: string[] }) =>
      assignJudgesToQuestion(queueId!, questionId, judgeIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-questions', queueId] });
    },
  });

  const runMutation = useMutation({
    mutationFn: (retry: boolean) => runEvaluations(queueId!, retry),
    onSuccess: (data) => {
      setRunResult(data);
      queryClient.invalidateQueries({ queryKey: ['evaluations'] });
    },
  });

  const handleJudgeChange = (questionId: string, judgeIds: string[]) => {
    assignMutation.mutate({ questionId, judgeIds });
  };

  const handleRunEvaluations = () => {
    runMutation.mutate(retryFailed);
  };

  if (questionsLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={() => navigate('/queues')}
            className="text-blue-600 hover:text-blue-900 mb-2"
          >
            ← Back to Queues
          </button>
          <h2 className="text-2xl font-bold text-gray-900">Queue: {queueId}</h2>
        </div>
        <Button onClick={() => setIsRunModalOpen(true)}>Run AI Judges</Button>
      </div>

      {questions.length === 0 ? (
        <Card className="p-6 text-center text-gray-500">
          No questions found in this queue.
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto overflow-y-visible">
            <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Question
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assigned Judges
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {questions.map(question => (
                <tr key={question.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">{question.questionText}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {question.questionType}
                  </td>
                  <td className="px-6 py-4 text-sm relative">
                    <MultiSelect
                      options={judges.map(j => ({ id: j.id, name: j.name }))}
                      selected={question.assignedJudges.map(j => j.id)}
                      onChange={(judgeIds) => handleJudgeChange(question.id, judgeIds)}
                      placeholder="Select judges..."
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>
      )}

      {isRunModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Run AI Judges</h3>
            <p className="text-sm text-gray-600 mb-4">
              Run AI Judges for all submissions in this queue?
            </p>
            <div className="mb-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={retryFailed}
                  onChange={e => setRetryFailed(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 block text-sm text-gray-900">
                  Include previously failed evaluations?
                </span>
              </label>
            </div>
            {runMutation.isPending && (
              <div className="mb-4 text-center text-blue-600">Running evaluations...</div>
            )}
            {runResult && (
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <p className="text-sm">
                  <strong>Planned:</strong> {runResult.planned}
                </p>
                <p className="text-sm">
                  <strong>Completed:</strong> {runResult.completed}
                </p>
                <p className="text-sm">
                  <strong>Failed:</strong> {runResult.failed}
                </p>
              </div>
            )}
            <div className="flex justify-end space-x-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setIsRunModalOpen(false);
                  setRunResult(null);
                }}
                disabled={runMutation.isPending}
              >
                {runResult ? 'Close' : 'Cancel'}
              </Button>
              {!runResult && (
                <Button onClick={handleRunEvaluations} disabled={runMutation.isPending}>
                  Run
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

