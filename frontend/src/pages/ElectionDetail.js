import React from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "react-query";
import { Calendar, Clock, Users, Vote, ArrowLeft } from "lucide-react";
import axios from "axios";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

const ElectionDetail = () => {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();

  const {
    data: election,
    isLoading,
    error,
  } = useQuery(
    ["election", id],
    () => axios.get(`/api/elections/${id}`).then((res) => res.data),
    {
      enabled: !!id,
    }
  );

  // Fallback: fetch candidates by electionId in case election.candidates isn't populated
  const { data: electionCandidates } = useQuery(
    ["electionCandidates", id],
    () => axios.get(`/api/candidates/election/${id}`).then((res) => res.data),
    { enabled: !!id }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (error || !election) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Error loading election details.</p>
        <Link to="/elections" className="btn btn-primary mt-4">
          Back to Elections
        </Link>
      </div>
    );
  }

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

  const status = getStatusBadge(election);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between slide-up">
        <div className="flex items-center space-x-4">
          <Link to="/elections" className="btn btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {election.title}
            </h1>
            <p className="mt-2 text-gray-600">{election.description}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${status.color}`}
        >
          {status.text}
        </span>
      </div>

      {/* Election Info */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Candidates */}
          <div className="card card-hover">
            <div className="card-header">
              <h2 className="card-title">Candidates</h2>
              <p className="card-description">
                {election.candidates?.length || 0} candidates running in this
                election
              </p>
            </div>
            <div className="card-content">
              {(election.candidates?.length || 0) > 0 || (electionCandidates?.length || 0) > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {(election.candidates && election.candidates.length > 0
                    ? election.candidates
                    : (electionCandidates || [])
                  ).map((candidate) => (
                    <div key={candidate._id} className="border rounded-lg p-4 hover-lift transition-all">
                      <div className="flex items-center space-x-3">
                        <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                          <Users className="h-6 w-6 text-primary-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">
                            {candidate.name}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {candidate.party}
                          </p>
                          <p className="text-sm text-gray-500">
                            {candidate.position}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-gray-600">
                        {candidate.bio}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">
                  No candidates added yet
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Election Details */}
          <div className="card card-hover">
            <div className="card-header">
              <h3 className="card-title">Election Details</h3>
            </div>
            <div className="card-content space-y-4">
              <div className="flex items-center text-sm">
                <Calendar className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Start Date</p>
                  <p className="text-gray-600">
                    {format(new Date(election.startDate), "MMM dd, yyyy HH:mm")}
                  </p>
                </div>
              </div>

              <div className="flex items-center text-sm">
                <Clock className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">End Date</p>
                  <p className="text-gray-600">
                    {format(new Date(election.endDate), "MMM dd, yyyy HH:mm")}
                  </p>
                </div>
              </div>

              <div className="flex items-center text-sm">
                <Vote className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Type</p>
                  <p className="text-gray-600 capitalize">{election.type}</p>
                </div>
              </div>

              <div className="flex items-center text-sm">
                <Users className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Total Votes</p>
                  <p className="text-gray-600">{election.totalVotes || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="card card-hover">
            <div className="card-header">
              <h3 className="card-title">Actions</h3>
            </div>
            <div className="card-content space-y-3">
              {status.text === "Active" && (
                isAuthenticated && user?.role === "voter" ? (
                  <Link
                    to={`/vote/${election._id}`}
                    className="btn btn-primary w-full hover-glow"
                  >
                    Cast Vote
                  </Link>
                ) : !isAuthenticated ? (
                  <Link
                    to="/login"
                    state={{ from: { pathname: `/vote/${election._id}` } }}
                    className="btn btn-outline w-full"
                  >
                    Login to Vote
                  </Link>
                ) : null
              )}

              <Link
                to={`/results/${election._id}`}
                className="btn btn-outline w-full"
              >
                View Results
              </Link>

              {election.results?.isPublished && (
                <Link
                  to={`/results/${election._id}`}
                  className="btn btn-secondary w-full"
                >
                  View Published Results
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ElectionDetail;
