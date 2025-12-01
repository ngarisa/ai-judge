import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getJudges, createJudge, updateJudge, toggleJudge, Judge, CreateJudgeInput } from '../api/judges';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Textarea from '../components/Textarea';

export default function JudgesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJudge, setEditingJudge] = useState<Judge | null>(null);
  const [formData, setFormData] = useState<CreateJudgeInput>({
    name: '',
    systemPrompt: '',
    targetModel: 'gpt-4o-mini',
    active: true,
  });

  const queryClient = useQueryClient();

  const { data: judges = [], isLoading } = useQuery({
    queryKey: ['judges'],
    queryFn: getJudges,
  });

  const createMutation = useMutation({
    mutationFn: createJudge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['judges'] });
      setIsModalOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateJudgeInput }) => updateJudge(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['judges'] });
      setIsModalOpen(false);
      setEditingJudge(null);
      resetForm();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: toggleJudge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['judges'] });
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      systemPrompt: '',
      targetModel: 'gpt-4o-mini',
      active: true,
    });
  };

  const handleOpenCreate = () => {
    setEditingJudge(null);
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (judge: Judge) => {
    setEditingJudge(judge);
    setFormData({
      name: judge.name,
      systemPrompt: judge.systemPrompt,
      targetModel: judge.targetModel,
      active: judge.active,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingJudge) {
      updateMutation.mutate({ id: editingJudge.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Judges</h2>
        <Button onClick={handleOpenCreate}>Create Judge</Button>
      </div>

      {judges.length === 0 ? (
        <Card className="p-6 text-center text-gray-500">
          No judges defined yet. Create your first judge to get started.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Model
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Active
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {judges.map(judge => (
                <tr key={judge.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {judge.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {judge.targetModel}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        judge.active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {judge.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(judge.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleOpenEdit(judge)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => toggleMutation.mutate(judge.id)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      {judge.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              {editingJudge ? 'Edit Judge' : 'Create Judge'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Textarea
                label="System Prompt / Rubric"
                value={formData.systemPrompt}
                onChange={e => setFormData({ ...formData, systemPrompt: e.target.value })}
                rows={6}
                required
              />
              <Input
                label="Target Model"
                value={formData.targetModel}
                onChange={e => setFormData({ ...formData, targetModel: e.target.value })}
                required
              />
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={e => setFormData({ ...formData, active: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="active" className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingJudge(null);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingJudge ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

