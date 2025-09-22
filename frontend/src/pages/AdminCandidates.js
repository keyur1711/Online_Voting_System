import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import {
  Plus,
  Edit,
  Trash2,
  Vote,
  Award,
  Phone,
  Mail,
  X,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const AdminCandidates = () => {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [selectedElection, setSelectedElection] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    party: "",
    position: "",
    bio: "",
    manifesto: "",
    phone: "",
    address: "",
    election: "",
  });

  // Fetch elections for dropdown
  const { data: electionsData, isLoading: electionsLoading, error: electionsError } = useQuery(
    "elections",
    () => axios.get("/api/elections").then((res) => res.data),
    {
      onError: (error) => {
        console.error("Error fetching elections:", error);
        toast.error("Failed to fetch elections");
      },
    }
  );

  const elections = electionsData?.elections || [];

  // Fetch candidates
  const { data: candidatesData, isLoading } = useQuery(
    ["candidates", selectedElection],
    () => {
      const url = selectedElection
        ? `/api/candidates?election=${selectedElection}`
        : "/api/candidates";
      return axios.get(url).then((res) => res.data);
    },
    {
      onError: (error) => {
        toast.error("Failed to fetch candidates");
      },
    }
  );

  // Create/Update candidate mutation
  const candidateMutation = useMutation(
    (candidateData) => {
      if (editingCandidate) {
        return axios.put(
          `/api/candidates/${editingCandidate._id}`,
          candidateData
        );
      } else {
        return axios.post("/api/candidates", candidateData);
      }
    },
    {
      onSuccess: () => {
        toast.success(
          editingCandidate
            ? "Candidate updated successfully!"
            : "Candidate created successfully!"
        );
        queryClient.invalidateQueries("candidates");
        queryClient.invalidateQueries("elections");
        setShowModal(false);
        resetForm();
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to save candidate"
        );
      },
    }
  );

  // Delete candidate mutation
  const deleteMutation = useMutation(
    (candidateId) => axios.delete(`/api/candidates/${candidateId}`),
    {
      onSuccess: () => {
        toast.success("Candidate deleted successfully!");
        queryClient.invalidateQueries("candidates");
        queryClient.invalidateQueries("elections");
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to delete candidate"
        );
      },
    }
  );

  // Toggle candidate status mutation
  const statusMutation = useMutation(
    (candidateId) => axios.put(`/api/candidates/${candidateId}/toggle-status`),
    {
      onSuccess: () => {
        toast.success("Candidate status updated!");
        queryClient.invalidateQueries("candidates");
        queryClient.invalidateQueries("elections");
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to update candidate status"
        );
      },
    }
  );

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      party: "",
      position: "",
      bio: "",
      manifesto: "",
      phone: "",
      address: "",
      election: "",
    });
    setEditingCandidate(null);
  };

  const handleEdit = (candidate) => {
    setEditingCandidate(candidate);
    setFormData({
      name: candidate.name,
      email: candidate.email,
      party: candidate.party,
      position: candidate.position,
      bio: candidate.bio,
      manifesto: candidate.manifesto,
      phone: candidate.phone,
      address: candidate.address,
      election: candidate.election?._id || candidate.election || "",
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Client-side validation
    if (!formData.name || formData.name.length < 2) {
      toast.error("Name must be at least 2 characters");
      return;
    }
    
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) {
      toast.error("Please provide a valid email address");
      return;
    }
    
    if (!formData.party || formData.party.length < 2) {
      toast.error("Party must be at least 2 characters");
      return;
    }
    
    if (!formData.position || formData.position.length < 2) {
      toast.error("Position must be at least 2 characters");
      return;
    }
    
    if (!formData.bio || formData.bio.length < 10) {
      toast.error("Bio must be at least 10 characters");
      return;
    }
    
    if (!formData.manifesto || formData.manifesto.length < 20) {
      toast.error("Manifesto must be at least 20 characters");
      return;
    }
    
    if (!formData.election) {
      toast.error("Please select an election");
      return;
    }
    
    // Prepare data for backend
    const candidateData = {
      name: formData.name,
      email: formData.email,
      party: formData.party,
      position: formData.position,
      bio: formData.bio,
      manifesto: formData.manifesto,
      election: formData.election,
      contactInfo: {
        phone: formData.phone,
        address: formData.address,
      },
    };
    
    candidateMutation.mutate(candidateData);
  };

  const handleDelete = (candidateId) => {
    if (window.confirm("Are you sure you want to delete this candidate?")) {
      deleteMutation.mutate(candidateId);
    }
  };

  const handleStatusToggle = (candidateId) => {
    statusMutation.mutate(candidateId);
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
            Candidates Management
          </h1>
          <p className="mt-2 text-gray-600">Manage candidates for elections</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Candidate
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-content">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Filter by Election
              </label>
              <select
                value={selectedElection}
                onChange={(e) => setSelectedElection(e.target.value)}
                className="input w-full max-w-xs"
              >
                <option value="">All Elections</option>
                {(Array.isArray(elections) ? elections : []).map((election) => (
                  <option key={election._id} value={election._id}>
                    {election.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-sm text-gray-500">
              {(Array.isArray(candidatesData?.candidates) ? candidatesData.candidates.length : 0)} candidates found
            </div>
          </div>
        </div>
      </div>

      {/* Candidates Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {(Array.isArray(candidatesData?.candidates) ? candidatesData.candidates : []).map((candidate) => (
          <div key={candidate._id} className="card">
            <div className="card-content">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="card-title text-lg">{candidate.name}</h3>
                  <p className="text-sm text-gray-600">{candidate.party}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    candidate.isActive
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {candidate.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-500">
                  <Award className="h-4 w-4 mr-2" />
                  <span>{candidate.position}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Vote className="h-4 w-4 mr-2" />
                  <span>{candidate.voteCount || 0} votes</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Mail className="h-4 w-4 mr-2" />
                  <span>{candidate.email}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Phone className="h-4 w-4 mr-2" />
                  <span>{candidate.phone}</span>
                </div>
              </div>

              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {candidate.bio}
              </p>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(candidate)}
                  className="btn btn-outline btn-sm"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(candidate._id)}
                  className="btn btn-outline btn-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </button>
                <button
                  onClick={() => handleStatusToggle(candidate._id)}
                  className={`btn btn-sm ${
                    candidate.isActive ? "btn-secondary" : "btn-primary"
                  }`}
                >
                  {candidate.isActive ? "Deactivate" : "Activate"}
                </button>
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
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-900 gradient-text">
                  {editingCandidate ? "Edit Candidate" : "Add New Candidate"}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600 hover:scale-110 transition-all duration-200"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {elections.length === 0 && !electionsLoading && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <Award className="h-5 w-5 text-amber-600 mr-2" />
                    <div>
                      <h3 className="text-sm font-semibold text-amber-800">No Elections Available</h3>
                      <p className="text-sm text-amber-700">
                        You need to create an election first before adding candidates.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {elections.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center">
                    <Vote className="h-5 w-5 text-blue-600 mr-2" />
                    <div>
                      <h3 className="text-sm font-semibold text-blue-800">Important Note</h3>
                      <p className="text-sm text-blue-700">
                        Candidates can only be added to elections with "Draft" status. 
                        Make sure the selected election is in draft mode.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter candidate name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter email address"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Party
                    </label>
                    <input
                      type="text"
                      value={formData.party}
                      onChange={(e) =>
                        setFormData({ ...formData, party: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter party name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Position *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.position}
                      onChange={(e) =>
                        setFormData({ ...formData, position: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter position"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Election *
                  </label>
                  <select
                    required
                    value={formData.election}
                    onChange={(e) =>
                      setFormData({ ...formData, election: e.target.value })
                    }
                    className="input w-full focus-ring"
                    disabled={electionsLoading}
                  >
                    <option value="">
                      {electionsLoading ? "Loading elections..." : "Select an election"}
                    </option>
                    {elections.map((election) => (
                      <option key={election._id} value={election._id}>
                        {election.title} ({election.type})
                      </option>
                    ))}
                  </select>
                  {electionsError && (
                    <p className="mt-1 text-sm text-red-600">
                      Failed to load elections. Please refresh the page.
                    </p>
                  )}
                  {elections.length === 0 && !electionsLoading && (
                    <p className="mt-1 text-sm text-amber-600">
                      No elections available. Create an election first.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Bio * <span className="text-sm text-gray-500">(min 10 characters)</span>
                  </label>
                  <textarea
                    required
                    value={formData.bio}
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                    className="input w-full h-24 focus-ring"
                    placeholder="Enter candidate bio (minimum 10 characters)"
                    minLength={10}
                  />
                  <div className={`text-xs mt-1 ${
                    formData.bio.length >= 10 ? 'text-green-600' : 
                    formData.bio.length > 0 ? 'text-amber-600' : 'text-gray-500'
                  }`}>
                    {formData.bio.length}/10 characters minimum
                    {formData.bio.length >= 10 && ' ✓'}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Manifesto * <span className="text-sm text-gray-500">(min 20 characters)</span>
                  </label>
                  <textarea
                    required
                    value={formData.manifesto}
                    onChange={(e) =>
                      setFormData({ ...formData, manifesto: e.target.value })
                    }
                    className="input w-full h-24 focus-ring"
                    placeholder="Enter candidate manifesto (minimum 20 characters)"
                    minLength={20}
                  />
                  <div className={`text-xs mt-1 ${
                    formData.manifesto.length >= 20 ? 'text-green-600' : 
                    formData.manifesto.length > 0 ? 'text-amber-600' : 'text-gray-500'
                  }`}>
                    {formData.manifesto.length}/20 characters minimum
                    {formData.manifesto.length >= 20 && ' ✓'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Address
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) =>
                        setFormData({ ...formData, address: e.target.value })
                      }
                      className="input w-full focus-ring"
                      placeholder="Enter address"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn btn-outline hover-glow"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={candidateMutation.isLoading || elections.length === 0}
                    className="btn btn-primary hover-glow group"
                  >
                    {candidateMutation.isLoading ? (
                      <>
                        <div className="loading-spinner-sm mr-2" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Award className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                        Save Candidate
                      </>
                    )}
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

export default AdminCandidates;