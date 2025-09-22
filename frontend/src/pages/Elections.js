import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import { Calendar, Clock, Users, Vote, Search } from "lucide-react";
import axios from "axios";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

const Elections = () => {
  const [filters, setFilters] = useState({
    status: "",
    type: "",
    search: "",
  });
  const { isAuthenticated, user } = useAuth();

  const {
    data: elections,
    isLoading,
    error,
  } = useQuery(["elections", filters], () => {
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.type) params.append("type", filters.type);
    if (filters.search) params.append("search", filters.search);

    return axios
      .get(`/api/elections?${params.toString()}`)
      .then((res) => res.data);
  }, {
    onError: (error) => {
      console.error("Error fetching elections:", error);
    }
  });


  const getStatusBadge = (election) => {
    const now = new Date();
    const startDate = new Date(election.startDate);
    const endDate = new Date(election.endDate);

    if (election.status === "draft") {
      return { text: "Draft", color: "bg-gray-100 text-gray-800" };
    }
    if (election.status === "cancelled") {
      return { text: "Cancelled", color: "bg-red-100 text-red-800" };
    }
    if (election.status === "completed") {
      return { text: "Completed", color: "bg-blue-100 text-blue-800" };
    }
    if (now < startDate) {
      return { text: "Upcoming", color: "bg-yellow-100 text-yellow-800" };
    }
    if (now >= startDate && now <= endDate) {
      return { text: "Active", color: "bg-green-100 text-green-800" };
    }
    return { text: "Ended", color: "bg-gray-100 text-gray-800" };
  };

  const getTimeRemaining = (election) => {
    const now = new Date();
    const endDate = new Date(election.endDate);

    if (now > endDate) return "Election has ended";

    const diff = endDate - now;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading elections...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Unable to load elections</h3>
          <p className="text-red-600 mb-4">
            Please make sure the backend server is running on port 5000
          </p>
          <div className="text-sm text-red-500">
            <p>To start the backend server:</p>
            <p className="font-mono bg-red-100 px-2 py-1 rounded mt-2">cd backend && npm start</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="slide-up">
        <h1 className="text-3xl font-bold text-gray-900">Elections</h1>
        <p className="mt-2 text-gray-600">
          Browse and participate in available elections
        </p>
        <div className="mt-4 w-20 h-1 bg-gradient-to-r from-primary-500 to-primary-700 rounded-full"></div>
      </div>

      {/* Filters */}
      <div className="card card-hover">
        <div className="card-content">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search elections..."
                  className="input pl-10"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters({ ...filters, search: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                className="input"
                value={filters.status}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value })
                }
              >
                <option value="">All Status</option>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                className="input"
                value={filters.type}
                onChange={(e) =>
                  setFilters({ ...filters, type: e.target.value })
                }
              >
                <option value="">All Types</option>
                <option value="general">General</option>
                <option value="presidential">Presidential</option>
                <option value="local">Local</option>
                <option value="referendum">Referendum</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Elections Grid */}
      {(!elections?.elections || elections?.elections?.length === 0) && (!elections || elections.length === 0) ? (
        <div className="text-center py-12">
          <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <Vote className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            No Elections Found
          </h3>
          <p className="text-lg text-gray-600 mb-8">
            {filters.search || filters.status || filters.type
              ? "Try adjusting your filters to see more results"
              : "No elections are currently available"}
          </p>
          {!filters.search && !filters.status && !filters.type && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl mx-auto">
              <h4 className="text-lg font-semibold text-blue-800 mb-2">Getting Started</h4>
              <p className="text-blue-700 mb-4">
                To create and manage elections, you need to log in as an administrator.
              </p>
              <div className="text-sm text-blue-600">
                <p><strong>Admin Login:</strong> admin@votingsystem.com / admin123</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {(elections?.elections || elections || []).map((election) => {
            const status = getStatusBadge(election);
            const timeRemaining = getTimeRemaining(election);

            return (
              <div
                key={election._id}
                className="card card-hover hover-lift transition-shadow"
              >
                <div className="card-header">
                  <div className="flex items-start justify-between">
                    <h3 className="card-title text-lg">{election.title}</h3>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color} shadow-sm`}
                    >
                      {status.text}
                    </span>
                  </div>
                  <p className="card-description mt-2">
                    {election.description}
                  </p>
                </div>

                <div className="card-content">
                  <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>
                        {format(new Date(election.startDate), "MMM dd, yyyy")} -{" "}
                        {format(new Date(election.endDate), "MMM dd, yyyy")}
                      </span>
                    </div>

                  <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-2" />
                      <span>{election.candidates?.length || 0} candidates</span>
                    </div>

                  <div className="flex items-center text-sm text-gray-600">
                      <Vote className="h-4 w-4 mr-2" />
                      <span>{election.totalVotes || 0} votes cast</span>
                    </div>

                    {status.text === "Active" && (
                      <div className="flex items-center text-sm text-green-600">
                        <Clock className="h-4 w-4 mr-2" />
                        <span>{timeRemaining}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/elections/${election._id}`}
                      className="btn btn-primary flex-1 hover-glow"
                    >
                      View Details
                    </Link>
                    {status.text === "Active" && (
                      isAuthenticated && user?.role === "voter" ? (
                        <Link
                          to={`/vote/${election._id}`}
                          className="btn btn-secondary"
                        >
                          Vote
                        </Link>
                      ) : !isAuthenticated ? (
                        <Link
                          to="/login"
                          state={{ from: { pathname: `/vote/${election._id}` } }}
                          className="btn btn-outline"
                        >
                          Login to Vote
                        </Link>
                      ) : null
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {elections?.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing page {elections.currentPage} of {elections.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              disabled={elections.currentPage === 1}
              className="btn btn-outline btn-sm"
            >
              Previous
            </button>
            <button
              disabled={elections.currentPage === elections.totalPages}
              className="btn btn-outline btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Elections;
