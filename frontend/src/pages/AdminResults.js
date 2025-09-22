import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Download,
  Eye,
  TrendingUp,
  Vote,
  Award,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const AdminResults = () => {
  const queryClient = useQueryClient();
  const [selectedElection, setSelectedElection] = useState("");
  const [showDetailedResults, setShowDetailedResults] = useState(false);

  // Fetch elections
  const { data: elections } = useQuery(
    "elections",
    () => axios.get("/api/elections").then((res) => res.data),
    {
      onError: (error) => {
        toast.error("Failed to fetch elections");
      },
    }
  );

  // Fetch election results
  const { data: electionResults, isLoading } = useQuery(
    ["electionResults", selectedElection],
    () => {
      if (!selectedElection) return null;
      return axios
        .get(`/api/elections/${selectedElection}/results`)
        .then((res) => {
          // Normalize backend shape to { election, candidateStats }
          return {
            election: res.data.election,
            candidateStats: res.data.results || [],
          };
        });
    },
    {
      enabled: !!selectedElection,
      onError: (error) => {
        toast.error("Failed to fetch election results");
      },
    }
  );

  // Fetch full election meta (for status and isPublished flags)
  const { data: electionMeta } = useQuery(
    ["electionMeta", selectedElection],
    () => {
      if (!selectedElection) return null;
      return axios.get(`/api/elections/${selectedElection}`).then((res) => res.data);
    },
    { enabled: !!selectedElection }
  );

  // Publish results mutation
  const publishMutation = useMutation(
    (electionId) => axios.post(`/api/elections/${electionId}/publish-results`),
    {
      onSuccess: () => {
        toast.success("Results published successfully!");
        queryClient.invalidateQueries("elections");
        queryClient.invalidateQueries("electionResults");
        queryClient.invalidateQueries("electionMeta");
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to publish results"
        );
      },
    }
  );

  // Download results mutation
  const downloadMutation = useMutation(
    async (electionId) => {
      const response = await axios.get(
        `/api/elections/${electionId}/export-results`,
        {
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `election-results-${electionId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
    {
      onSuccess: () => {
        toast.success("Results downloaded successfully!");
      },
      onError: (error) => {
        toast.error("Failed to download results");
      },
    }
  );

  const handlePublishResults = (electionId) => {
    if (
      window.confirm(
        "Are you sure you want to publish these results? This action cannot be undone."
      )
    ) {
      publishMutation.mutate(electionId);
    }
  };

  const handleDownloadResults = (electionId) => {
    downloadMutation.mutate(electionId);
  };


  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "upcoming":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Prepare chart data
  const chartData =
    (electionResults?.candidateStats || []).map((candidate) => ({
      name: candidate.candidateName,
      votes: candidate.totalVotes || 0,
      percentage: candidate.percentage || 0,
    })) || [];

  const totalVotesForPie = chartData.reduce((sum, item) => sum + (item.votes || 0), 0);
  const pieData = chartData.map((item, index) => ({
    name: item.name,
    value: item.votes,
    color: `hsl(${(index * 137.5) % 360}, 70%, 50%)`,
  }));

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
          <h1 className="text-3xl font-bold text-gray-900">Election Results</h1>
          <p className="mt-2 text-gray-600">View and manage election results</p>
        </div>
      </div>

      {/* Election Selection */}
      <div className="card">
        <div className="card-content">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Election
              </label>
              <select
                value={selectedElection}
                onChange={(e) => setSelectedElection(e.target.value)}
                className="input w-full max-w-md"
              >
                <option value="">Choose an election...</option>
                {((elections && elections.elections) ? elections.elections : (Array.isArray(elections) ? elections : [])).map((election) => (
                  <option key={election._id} value={election._id}>
                    {election.title} - {election.status}
                  </option>
                ))}
              </select>
            </div>
            {selectedElection && (
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowDetailedResults(!showDetailedResults)}
                  className="btn btn-outline"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {showDetailedResults ? "Hide Details" : "Show Details"}
                </button>
                <button
                  onClick={() => handleDownloadResults(selectedElection)}
                  className="btn btn-secondary"
                  disabled={downloadMutation.isLoading}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedElection && electionResults ? (
        <div className="space-y-6">
          {/* Election Info */}
          <div className="card">
            <div className="card-content">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {electionResults.election?.title}
                  </h2>
                  {electionMeta?.type && (
                    <p className="text-gray-600 mt-1 capitalize">Type: {electionMeta.type}</p>
                  )}
                </div>
                {electionMeta?.status && (
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                      electionMeta.status
                    )}`}
                  >
                    {electionMeta.status}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary-600">
                    {electionResults.election?.totalVotes || 0}
                  </div>
                  <div className="text-sm text-gray-500">Total Votes</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {electionResults.election?.totalVoters || 0}
                  </div>
                  <div className="text-sm text-gray-500">Eligible Voters</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {(electionResults.election?.totalVoters || 0) > 0
                      ? ((electionResults.election?.totalVotes / electionResults.election?.totalVoters) * 100).toFixed(1)
                      : 0}%
                  </div>
                  <div className="text-sm text-gray-500">Turnout Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {electionResults.candidateStats?.length || 0}
                  </div>
                  <div className="text-sm text-gray-500">Candidates</div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart */}
            <div className="card">
              <div className="card-content">
                <h3 className="text-lg font-semibold mb-4">
                  Vote Distribution
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="votes" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Pie Chart */}
            <div className="card">
              <div className="card-content">
                <h3 className="text-lg font-semibold mb-4">Vote Percentage</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) =>
                          `${name}: ${totalVotesForPie > 0 ? ((value / totalVotesForPie) * 100).toFixed(1) : 0}%`
                        }
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="card">
            <div className="card-content">
              <h3 className="text-lg font-semibold mb-4">Detailed Results</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rank
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Candidate
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Party
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Position
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Votes
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Percentage
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(electionResults.candidateStats || [])
                      .sort((a, b) => (b.totalVotes || 0) - (a.totalVotes || 0))
                      .map((candidate, index) => (
                        <tr key={candidate.candidateId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                                  <Award className="h-5 w-5 text-primary-600" />
                                </div>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {candidate.candidateName}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {candidate.candidateParty}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {candidate.position || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {candidate.totalVotes || 0}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {candidate.percentage || 0}%
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="card">
            <div className="card-content">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold">Results Management</h3>
                  <p className="text-gray-600">
                    Publish results to make them visible to voters
                  </p>
                </div>
                <div className="flex space-x-3">
                  {electionResults.election?.status === "completed" &&
                    !electionResults.election?.results?.isPublished && (
                      <button
                        onClick={() => handlePublishResults(selectedElection)}
                        className="btn btn-primary"
                        disabled={publishMutation.isLoading}
                      >
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Publish Results
                      </button>
                    )}
                  {electionResults.election?.results?.isPublished && (
                    <span className="flex items-center text-green-600">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Results Published
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-content text-center py-12">
            <Vote className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No Election Selected
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Select an election to view its results
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminResults;
