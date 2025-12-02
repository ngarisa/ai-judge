import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEvaluations, EvaluationsFilters } from '../api/evaluations';
import { getJudges } from '../api/judges';
import { getQueues } from '../api/queues';
import { getQuestionTemplates } from '../api/questionTemplates';
import { getCostStats } from '../api/costStats';
import Card from '../components/Card';
import Button from '../components/Button';
import Tag from '../components/Tag';

export default function ResultsPage() {
  const [filters, setFilters] = useState<EvaluationsFilters>({});
  const [judgeIds, setJudgeIds] = useState<string[]>([]);
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [verdicts, setVerdicts] = useState<string[]>([]);
  const [queueId, setQueueId] = useState<string>('');

  const { data: judges = [] } = useQuery({
    queryKey: ['judges'],
    queryFn: getJudges,
  });

  const { data: queues = [] } = useQuery({
    queryKey: ['queues'],
    queryFn: getQueues,
  });

  const { data: questionTemplates = [] } = useQuery({
    queryKey: ['question-templates'],
    queryFn: getQuestionTemplates,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['evaluations', filters],
    queryFn: () => getEvaluations(filters),
  });

  const { data: costStats } = useQuery({
    queryKey: ['cost-stats'],
    queryFn: getCostStats,
  });

  const handleApplyFilters = () => {
    setFilters({
      judgeIds: judgeIds.length > 0 ? judgeIds : undefined,
      questionTemplateIds: questionIds.length > 0 ? questionIds : undefined,
      verdicts: verdicts.length > 0 ? (verdicts as any) : undefined,
      queueId: queueId || undefined,
    });
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const evaluations = data?.evaluations || [];
  const summary = data?.summary || {
    total: 0,
    passCount: 0,
    failCount: 0,
    inconclusiveCount: 0,
    passRate: 0,
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Results</h2>

      {costStats && (
        <Card className="p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Cost Statistics (Today)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Total Tokens</div>
              <div className="text-2xl font-bold text-gray-900">
                {costStats.today.totalTokens.toLocaleString()}
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Dollars Spent</div>
              <div className="text-2xl font-bold text-gray-900">
                {costStats.today.dollarsSpent < 0.0001
                  ? `$${costStats.today.dollarsSpent.toExponential(2)}`
                  : `$${costStats.today.dollarsSpent.toFixed(6)}`}
              </div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Avg Cost per Submission</div>
              <div className="text-2xl font-bold text-gray-900">
                {costStats.averageCostPerSubmission < 0.0001
                  ? `$${costStats.averageCostPerSubmission.toExponential(2)}`
                  : `$${costStats.averageCostPerSubmission.toFixed(6)}`}
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Active Judges</div>
              <div className="text-2xl font-bold text-gray-900">
                {costStats.activeJudgesCount}
              </div>
            </div>
          </div>
          {costStats.costPerJudge.length > 0 && (
            <div>
              <h4 className="text-md font-semibold text-gray-900 mb-3">Cost per Judge</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Judge
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Evaluations
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Total Cost
                      </th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        Avg Cost
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {costStats.costPerJudge.map(judge => (
                      <tr key={judge.judgeId}>
                        <td className="px-4 py-2 text-sm text-gray-900">{judge.judgeName}</td>
                        <td className="px-4 py-2 text-sm text-gray-500">
                          {judge.evaluationCount}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {judge.totalCost < 0.0001
                            ? `$${judge.totalCost.toExponential(2)}`
                            : `$${judge.totalCost.toFixed(6)}`}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {judge.averageCost < 0.0001
                            ? `$${judge.averageCost.toExponential(2)}`
                            : `$${judge.averageCost.toFixed(6)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card className="p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Judges</label>
            <select
              multiple
              value={judgeIds}
              onChange={e => {
                const selected = Array.from(e.target.selectedOptions, option => option.value);
                setJudgeIds(selected);
              }}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              size={5}
            >
              {judges.map(j => (
                <option key={j.id} value={j.id}>
                  {j.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">Hold Cmd/Ctrl to select multiple</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Questions</label>
            <select
              multiple
              value={questionIds}
              onChange={e => {
                const selected = Array.from(e.target.selectedOptions, option => option.value);
                setQuestionIds(selected);
              }}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              size={5}
            >
              {questionTemplates.map(qt => (
                <option key={qt.id} value={qt.id}>
                  {qt.questionText.length > 50 ? `${qt.questionText.substring(0, 50)}...` : qt.questionText}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">Hold Cmd/Ctrl to select multiple</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Verdicts</label>
            <div className="space-y-2">
              {['pass', 'fail', 'inconclusive'].map(verdict => (
                <label key={verdict} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={verdicts.includes(verdict)}
                    onChange={e => {
                      if (e.target.checked) {
                        setVerdicts([...verdicts, verdict]);
                      } else {
                        setVerdicts(verdicts.filter(v => v !== verdict));
                      }
                    }}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 block text-sm text-gray-900 capitalize">{verdict}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Queue</label>
            <select
              value={queueId}
              onChange={e => setQueueId(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            >
              <option value="">All queues</option>
              {queues.map(q => (
                <option key={q.queueId} value={q.queueId}>
                  {q.queueId}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Button onClick={handleApplyFilters}>Apply Filters</Button>
      </Card>

      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Summary</h3>
          <div className="text-2xl font-bold text-gray-900">
            {summary.passRate.toFixed(1)}% pass ({summary.passCount} / {summary.total} evaluations)
          </div>
        </div>
        <div className="flex space-x-4">
          <div className="flex-1">
            <div className="text-sm text-gray-600 mb-1">Pass</div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500"
                style={{ width: `${summary.total > 0 ? (summary.passCount / summary.total) * 100 : 0}%` }}
              />
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">{summary.passCount}</div>
          </div>
          <div className="flex-1">
            <div className="text-sm text-gray-600 mb-1">Fail</div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-red-500"
                style={{ width: `${summary.total > 0 ? (summary.failCount / summary.total) * 100 : 0}%` }}
              />
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">{summary.failCount}</div>
          </div>
          <div className="flex-1">
            <div className="text-sm text-gray-600 mb-1">Inconclusive</div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-500"
                style={{
                  width: `${summary.total > 0 ? (summary.inconclusiveCount / summary.total) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="text-sm font-medium text-gray-900 mt-1">{summary.inconclusiveCount}</div>
          </div>
        </div>
      </Card>

      {evaluations.length === 0 ? (
        <Card className="p-6 text-center text-gray-500">
          No evaluations found. Run AI Judges on a queue to generate results.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submission ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Queue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Question
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Judge
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Verdict
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reasoning
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {evaluations.map(eval_ => (
                <tr key={eval_.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {eval_.submissionId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {eval_.queueId}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {eval_.questionMeta.questionText}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {eval_.judge.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Tag variant={eval_.verdict}>{eval_.verdict}</Tag>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-md truncate" title={eval_.reasoning}>
                    {eval_.reasoning}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(eval_.createdAt).toLocaleString(undefined, {
                      year: 'numeric',
                      month: 'numeric',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>
      )}
    </div>
  );
}

