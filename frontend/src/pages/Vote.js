import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "react-query";
import {
  CheckCircle,
  AlertCircle,
  Vote as VoteIcon,
  Users,
  Clock,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const Vote = () => {
  const { electionId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: election, isLoading } = useQuery(
    ["election", electionId],
    () => axios.get(`/api/elections/${electionId}`).then((res) => res.data),
    {
      enabled: !!electionId,
    }
  );

  const { data: hasVoted } = useQuery(
    ["voteCheck", electionId],
    () => axios.get(`/api/votes/check/${electionId}`).then((res) => res.data),
    {
      enabled: !!electionId,
    }
  );

  const voteMutation = useMutation(
    (candidateId) =>
      axios.post("/api/votes", {
        election: electionId,
        candidate: candidateId,
      }),
    {
      onSuccess: () => {
        toast.success("Vote cast successfully!");
        queryClient.invalidateQueries(["voteCheck", electionId]);
        queryClient.invalidateQueries(["election", electionId]);
        navigate(`/elections/${electionId}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to cast vote");
      },
    }
  );

  const handleVote = async () => {
    if (!selectedCandidate) {
      toast.error("Please select a candidate");
      return;
    }

    setIsSubmitting(true);
    try {
      await voteMutation.mutateAsync(selectedCandidate);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Election not found</p>
      </div>
    );
  }

  if (hasVoted?.hasVoted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="card">
          <div className="card-content">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
            <h2 className="mt-4 text-2xl font-bold text-gray-900">
              Vote Already Cast
            </h2>
            <p className="mt-2 text-gray-600">
              You have already voted in this election.
            </p>
            <div className="mt-6">
              <button
                onClick={() => navigate(`/elections/${electionId}`)}
                className="btn btn-primary"
              >
                View Election Details
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const now = new Date();
  const startDate = new Date(election.startDate);
  const endDate = new Date(election.endDate);

  if (now < startDate) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="card">
          <div className="card-content">
            <Clock className="mx-auto h-12 w-12 text-yellow-500" />
            <h2 className="mt-4 text-2xl font-bold text-gray-900">
              Voting Not Started
            </h2>
            <p className="mt-2 text-gray-600">
              Voting for this election has not started yet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (now > endDate) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="card">
          <div className="card-content">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h2 className="mt-4 text-2xl font-bold text-gray-900">
              Voting Ended
            </h2>
            <p className="mt-2 text-gray-600">
              Voting for this election has ended.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">{election.title}</h1>
        <p className="mt-2 text-gray-600">{election.description}</p>
        <div className="mt-4 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
          <VoteIcon className="h-4 w-4 mr-2" />
          Voting is Active
        </div>
      </div>

      {/* Instructions */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="card-content">
          <h3 className="font-medium text-blue-900">Voting Instructions</h3>
          <ul className="mt-2 text-sm text-blue-800 space-y-1">
            <li>• Select your preferred candidate from the list below</li>
            <li>• Review your selection before submitting</li>
            <li>• Once submitted, your vote cannot be changed</li>
            <li>• Your vote is anonymous and secure</li>
          </ul>
        </div>
      </div>

      {/* Candidates */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">
          Select Your Candidate
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {election.candidates?.map((candidate) => (
            <div
              key={candidate._id}
              className={`card cursor-pointer transition-all ${
                selectedCandidate === candidate._id
                  ? "ring-2 ring-primary-500 bg-primary-50"
                  : "hover:shadow-md"
              }`}
              onClick={() => setSelectedCandidate(candidate._id)}
            >
              <div className="card-content">
                <div className="flex items-center space-x-3">
                  <div
                    className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                      selectedCandidate === candidate._id
                        ? "border-primary-500 bg-primary-500"
                        : "border-gray-300"
                    }`}
                  >
                    {selectedCandidate === candidate._id && (
                      <CheckCircle className="h-3 w-3 text-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">
                      {candidate.name}
                    </h3>
                    <p className="text-sm text-gray-600">{candidate.party}</p>
                    <p className="text-sm text-gray-500">
                      {candidate.position}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-gray-600">{candidate.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Vote */}
      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Ready to Vote?</h3>
              <p className="text-sm text-gray-600">
                {selectedCandidate
                  ? "You have selected a candidate. Click submit to cast your vote."
                  : "Please select a candidate to continue."}
              </p>
            </div>
            <button
              onClick={handleVote}
              disabled={!selectedCandidate || isSubmitting}
              className="btn btn-primary btn-lg"
            >
              {isSubmitting ? (
                <div className="flex items-center">
                  <div className="loading-spinner mr-2"></div>
                  Submitting...
                </div>
              ) : (
                <>
                  <VoteIcon className="h-5 w-5 mr-2" />
                  Submit Vote
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Vote;
