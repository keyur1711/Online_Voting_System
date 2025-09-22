import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import {
  Plus,
  Edit,
  Trash2,
  Play,
  Square,
  Users,
  Calendar,
  Clock,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const AdminElections = () => {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingElection, setEditingElection] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    type: "general",
    maxVotesPerUser: 1,
    allowMultipleCandidates: false,
    settings: {
      requireVoterVerification: true,
      allowAnonymousVoting: false,
      showLiveResults: false,
    },
  });

  // Fetch elections
  const { data: elections, isLoading } = useQuery(
    "elections",
    () => axios.get("/api/elections").then((res) => res.data),
    {
      onError: (error) => {
        toast.error("Failed to fetch elections");
      },
    }
  );

  // Create/Update election mutation
  const electionMutation = useMutation(
    (electionData) => {
      if (editingElection) {
        return axios.put(`/api/elections/${editingElection._id}`, electionData);
      } else {
        return axios.post("/api/elections", electionData);
      }
    },
    {
      onSuccess: () => {
        toast.success(
          editingElection
            ? "Election updated successfully!"
            : "Election created successfully!"
        );
        queryClient.invalidateQueries("elections");
        setShowModal(false);
        resetForm();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to save election");
      },
    }
  );

  // Delete election mutation
  const deleteMutation = useMutation(
    (electionId) => axios.delete(`/api/elections/${electionId}`),
    {
      onSuccess: () => {
        toast.success("Election deleted successfully!");
        queryClient.invalidateQueries("elections");
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to delete election"
        );
      },
    }
  );

  // Start/End election mutation with date preflight for starting
  const statusMutation = useMutation(
    async ({ election, action }) => {
      if (action === "start") {
        // Prevent start if no candidates
        if (!election.candidates || election.candidates.length === 0) {
          throw new Error("Cannot start election without candidates");
        }

        const now = new Date();
        const start = new Date(election.startDate);
        const end = new Date(election.endDate);

        // If start is in the future or end is before now, patch dates to include now
        let needsUpdate = false;
        const updatePayload = {};
        if (isNaN(start.getTime()) || start > now) {
          updatePayload.startDate = now.toISOString();
          needsUpdate = true;
        }
        if (isNaN(end.getTime()) || end <= now) {
          const oneDayMs = 24 * 60 * 60 * 1000;
          updatePayload.endDate = new Date(now.getTime() + oneDayMs).toISOString();
          needsUpdate = true;
        }
        if (needsUpdate) {
          await axios.put(`/api/elections/${election._id}`, updatePayload);
        }
        return axios.post(`/api/elections/${election._id}/start`);
      }
      // end
      return axios.post(`/api/elections/${election._id}/end`);
    },
    {
      onSuccess: (_, { action }) => {
        toast.success(`Election ${action}ed successfully!`);
        queryClient.invalidateQueries("elections");
      },
      onError: (error) => {
        const message = error.response?.data?.message || error.message || "Failed to update election status";
        toast.error(message);
      },
    }
  );

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      startDate: "",
      endDate: "",
      type: "general",
      maxVotesPerUser: 1,
      allowMultipleCandidates: false,
      settings: {
        requireVoterVerification: true,
        allowAnonymousVoting: false,
        showLiveResults: false,
      },
    });
    setEditingElection(null);
  };

  const handleEdit = (election) => {
    setEditingElection(election);
    setFormData({
      title: election.title,
      description: election.description,
      startDate: election.startDate
        ? new Date(election.startDate).toISOString().slice(0, 16)
        : "",
      endDate: election.endDate
        ? new Date(election.endDate).toISOString().slice(0, 16)
        : "",
      type: election.type || "general",
      maxVotesPerUser: election.maxVotesPerUser || 1,
      allowMultipleCandidates: election.allowMultipleCandidates || false,
      settings: election.settings || {
        requireVoterVerification: true,
        allowAnonymousVoting: false,
        showLiveResults: false,
      },
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Client-side validation
    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);

    if (endDate <= startDate) {
      toast.error("End date must be after start date");
      return;
    }
    
    if (formData.title.length < 5) {
      toast.error("Title must be at least 5 characters");
      return;
    }
    
    if (formData.description.length < 10) {
      toast.error("Description must be at least 10 characters");
      return;
    }
    
    electionMutation.mutate(formData);
  };

  const handleDelete = (electionId) => {
    if (window.confirm("Are you sure you want to delete this election?")) {
      deleteMutation.mutate(electionId);
    }
  };

  const handleStatusChange = (election, action) => {
    statusMutation.mutate({ election, action });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "draft":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Elections Management
          </h1>
          <p className="mt-2 text-gray-600">
            Create, manage, and monitor elections
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Create Election
        </button>
      </div>

      {/* Elections Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {((elections && elections.elections) ? elections.elections : (Array.isArray(elections) ? elections : [])).map((election) => (
          <div key={election._id} className="card">
            <div className="card-content">
              <div className="flex justify-between items-start mb-4">
                <h3 className="card-title text-lg">{election.title}</h3>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                    election.status
                  )}`}
                >
                  {election.status}
                </span>
              </div>

              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {election.description}
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-500">
                  <Calendar className="h-4 w-4 mr-2" />
                  <span>Start: {formatDate(election.startDate)}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Clock className="h-4 w-4 mr-2" />
                  <span>End: {formatDate(election.endDate)}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Users className="h-4 w-4 mr-2" />
                  <span>{election.candidates?.length || 0} candidates</span>
                </div>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(election)}
                  className="btn btn-outline btn-sm"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(election._id)}
                  className="btn btn-outline btn-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </button>
                {String(election.status).toLowerCase() === "draft" && (
                  <button
                    onClick={() => handleStatusChange(election, "start")}
                    className="btn btn-primary btn-sm"
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Start
                  </button>
                )}
                {String(election.status).toLowerCase() === "active" && (
                  <button
                    onClick={() => handleStatusChange(election, "end")}
                    className="btn btn-secondary btn-sm"
                  >
                    <Square className="h-4 w-4 mr-1" />
                    End
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4">
                {editingElection ? "Edit Election" : "Create New Election"}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="input w-full"
                    placeholder="Enter election title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="input w-full h-24"
                    placeholder="Enter election description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.startDate}
                      onChange={(e) =>
                        setFormData({ ...formData, startDate: e.target.value })
                      }
                      className="input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.endDate}
                      onChange={(e) =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                      className="input w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Election Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="input w-full"
                  >
                    <option value="general">General Election</option>
                    <option value="presidential">Presidential Election</option>
                    <option value="local">Local Election</option>
                    <option value="referendum">Referendum</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Votes Per User
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.maxVotesPerUser}
                      onChange={(e) =>
                        setFormData({ ...formData, maxVotesPerUser: parseInt(e.target.value) })
                      }
                      className="input w-full"
                    />
                  </div>
                  <div className="flex items-center pt-6">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.allowMultipleCandidates}
                        onChange={(e) =>
                          setFormData({ ...formData, allowMultipleCandidates: e.target.checked })
                        }
                        className="mr-2"
                      />
                      Allow Multiple Candidates
                    </label>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-medium text-gray-700">Election Settings</h3>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.settings.requireVoterVerification}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              requireVoterVerification: e.target.checked,
                            },
                          })
                        }
                        className="mr-2"
                      />
                      Require Voter Verification
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.settings.allowAnonymousVoting}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              allowAnonymousVoting: e.target.checked,
                            },
                          })
                        }
                        className="mr-2"
                      />
                      Allow Anonymous Voting
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.settings.showLiveResults}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              showLiveResults: e.target.checked,
                            },
                          })
                        }
                        className="mr-2"
                      />
                      Show Live Results
                    </label>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn btn-outline"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={electionMutation.isLoading}
                    className="btn btn-primary"
                  >
                    {electionMutation.isLoading ? "Saving..." : "Save Election"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminElections;
