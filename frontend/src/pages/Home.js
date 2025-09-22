import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import {
  Vote,
  Shield,
  BarChart3,
  Clock,
  Users,
  CheckCircle,
  Calendar,
  Eye,
} from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";

const Home = () => {
  const { isAuthenticated, user } = useAuth();

  // Fetch all elections to show on home page
  const { data: electionsData, isLoading: electionsLoading, error: electionsError } = useQuery(
    "elections",
    () => axios.get("/api/elections").then((res) => res.data),
    {
      onError: (error) => {
        console.error("Error fetching elections:", error);
      },
    }
  );

  const elections = electionsData?.elections || electionsData || [];

  const { data: stats } = useQuery(
    "homeStats",
    () => axios.get("/api/elections?limit=5").then((res) => res.data),
    {
      enabled: isAuthenticated && user?.role === "admin",
      onError: (error) => {
        console.error("Error fetching stats:", error);
      }
    }
  );

  const features = [
    {
      icon: Shield,
      title: "Secure Voting",
      description:
        "Advanced encryption and security measures ensure your vote is protected and anonymous.",
    },
    {
      icon: Vote,
      title: "Easy to Use",
      description:
        "Simple and intuitive interface makes voting accessible to everyone.",
    },
    {
      icon: BarChart3,
      title: "Real-time Results",
      description:
        "View live election results and detailed analytics as votes are cast.",
    },
    {
      icon: Users,
      title: "Transparent Process",
      description:
        "Complete transparency in the voting process with verifiable results.",
    },
  ];

  return (
    <div className="space-y-12">

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        
        <div className="relative px-4 py-20 sm:px-6 sm:py-32 lg:px-8">
          <div className="text-center fade-in">
            <h1 className="text-5xl font-bold tracking-tight text-white sm:text-7xl gradient-text">
              Secure Online Voting
            </h1>
            <p className="mt-8 max-w-3xl mx-auto text-xl text-primary-100 leading-relaxed">
              Cast your vote with confidence using our secure, transparent, and
              user-friendly online voting system. Built with cutting-edge technology
              to ensure every vote counts.
            </p>
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6">
              <Link
                to="/elections"
                className="btn btn-lg bg-white text-primary-600 hover:bg-gray-50 hover-glow shadow-strong"
              >
                <Vote className="h-5 w-5 mr-2" />
                View Elections
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="btn btn-lg btn-outline text-white border-white/30 hover:bg-white hover:text-primary-600 glass"
                >
                  <Users className="h-5 w-5 mr-2" />
                  Get Started
                </Link>
              )}
            </div>
            
            {/* Trust indicators */}
            <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/10 rounded-full mb-3">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <p className="text-sm text-primary-100 font-medium">100% Secure</p>
              </div>
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/10 rounded-full mb-3">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <p className="text-sm text-primary-100 font-medium">Verified Results</p>
              </div>
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/10 rounded-full mb-3">
                  <BarChart3 className="h-6 w-6 text-white" />
                </div>
                <p className="text-sm text-primary-100 font-medium">Real-time Analytics</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Elections Section */}
      {electionsLoading && (
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading elections...</p>
        </div>
      )}
      
      {electionsError && (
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
      )}

      {!electionsLoading && !electionsError && elections.length === 0 && (
        <section className="py-16 bg-gradient-to-b from-white to-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                <Vote className="h-8 w-8 text-gray-400" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                No Active Elections
              </h2>
              <p className="text-xl text-gray-600 mb-8">
                There are currently no active elections. Check back later or browse all elections.
              </p>
              
              {/* Show all elections if available */}
              {elections.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Available Elections</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {elections.slice(0, 3).map((election, index) => (
                      <div
                        key={election._id}
                        className="card card-hover hover-lift group"
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-2">
                              <div className="p-2 bg-gray-100 rounded-lg">
                                <Vote className="h-5 w-5 text-gray-600" />
                              </div>
                              <span className={`badge ${
                                election.status === 'draft' ? 'badge-secondary' :
                                election.status === 'active' ? 'badge-success' :
                                election.status === 'completed' ? 'badge-primary' :
                                'badge-error'
                              }`}>
                                {election.status.charAt(0).toUpperCase() + election.status.slice(1)}
                              </span>
                            </div>
                            <span className="text-sm text-gray-500">
                              {election.type}
                            </span>
                          </div>

                          <h4 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                            {election.title}
                          </h4>
                          <p className="text-gray-600 mb-4 line-clamp-2">
                            {election.description}
                          </p>

                          <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {format(new Date(election.endDate), "MMM dd, yyyy")}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users className="h-4 w-4" />
                              <span>{election.candidates?.length || 0} candidates</span>
                            </div>
                          </div>

                          <Link
                            to={`/elections/${election._id}`}
                            className="btn btn-primary w-full text-center hover-glow group"
                          >
                            <Eye className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                            View Details
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                  {elections.length > 3 && (
                    <div className="mt-6">
                      <Link
                        to="/elections"
                        className="btn btn-outline hover-glow"
                      >
                        View All Elections ({elections.length})
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl mx-auto">
                <h3 className="text-lg font-semibold text-blue-800 mb-2">What can you do?</h3>
                <div className="text-blue-700 mb-4 space-y-2">
                  <p>• Browse all elections (including upcoming ones)</p>
                  <p>• Check your profile and voting history</p>
                  <p>• Contact an administrator if you need help</p>
                </div>
                <div className="flex space-x-4 justify-center">
                  <Link
                    to="/elections"
                    className="btn btn-primary hover-glow"
                  >
                    Browse All Elections
                  </Link>
                  {isAuthenticated && (
                    <Link
                      to="/profile"
                      className="btn btn-outline hover-glow"
                    >
                      My Profile
                    </Link>
                  )}
                </div>
                {!isAuthenticated && (
                  <div className="mt-4 text-sm text-blue-600">
                    <p><strong>Admin Login:</strong> admin@votingsystem.com / admin123</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {elections.length > 0 && (
        <section className="py-16 bg-gradient-to-b from-white to-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center slide-up">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Available Elections
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Browse and participate in available elections
              </p>
              <div className="mt-6 w-24 h-1 bg-gradient-to-r from-primary-500 to-primary-700 mx-auto rounded-full"></div>
            </div>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {elections.map((election, index) => (
                <div
                  key={election._id}
                  className="card card-hover hover-lift group"
                  style={{animationDelay: `${index * 0.1}s`}}
                >
                  <div className="card-header">
                    <div className="flex items-start justify-between">
                      <h3 className="card-title text-lg group-hover:text-primary-600 transition-colors">
                        {election.title}
                      </h3>
                      <span className={`badge ${
                        election.status === 'draft' ? 'badge-secondary' :
                        election.status === 'active' ? 'badge-success animate-pulse-slow' :
                        election.status === 'completed' ? 'badge-primary' :
                        'badge-error'
                      }`}>
                        <Clock className="w-3 h-3 mr-1" />
                        {election.status.charAt(0).toUpperCase() + election.status.slice(1)}
                      </span>
                    </div>
                    <p className="card-description mt-3">{election.description}</p>
                  </div>
                  <div className="card-content">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Type:</span>
                        <span className="font-medium text-gray-900">{election.type}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Candidates:</span>
                        <span className="font-medium text-gray-900">{election.candidates?.length || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Votes:</span>
                        <span className="font-medium text-gray-900">{election.totalVotes || 0}</span>
                      </div>
                    </div>
                    <div className="mt-6">
                      <Link
                        to={`/elections/${election._id}`}
                        className="btn btn-primary w-full hover-glow"
                      >
                        <Vote className="h-4 w-4 mr-2" />
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center slide-up">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Built with cutting-edge technology, security, transparency, and user experience in mind
            </p>
            <div className="mt-6 w-24 h-1 bg-gradient-to-r from-primary-500 to-primary-700 mx-auto rounded-full"></div>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div 
                  key={index} 
                  className="text-center group hover-lift"
                  style={{animationDelay: `${index * 0.1}s`}}
                >
                  <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200 group-hover:from-primary-200 group-hover:to-primary-300 transition-all duration-300 shadow-soft group-hover:shadow-medium">
                    <Icon className="h-8 w-8 text-primary-600 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <h3 className="mt-6 text-xl font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="mt-4 text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats Section (Admin only) */}
      {isAuthenticated && user?.role === "admin" && stats && (
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-900">
                System Overview
              </h2>
              <p className="mt-4 text-lg text-gray-600">
                Quick overview of your voting system
              </p>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card text-center">
                <div className="card-content">
                  <div className="flex items-center justify-center h-12 w-12 mx-auto rounded-md bg-blue-100">
                    <Vote className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-gray-900">
                    {stats.total || 0}
                  </h3>
                  <p className="text-sm text-gray-600">Total Elections</p>
                </div>
              </div>
              <div className="card text-center">
                <div className="card-content">
                  <div className="flex items-center justify-center h-12 w-12 mx-auto rounded-md bg-green-100">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-gray-900">
                    {elections?.length || 0}
                  </h3>
                  <p className="text-sm text-gray-600">Total Elections</p>
                </div>
              </div>
              <div className="card text-center">
                <div className="card-content">
                  <div className="flex items-center justify-center h-12 w-12 mx-auto rounded-md bg-purple-100">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-gray-900">-</h3>
                  <p className="text-sm text-gray-600">Total Voters</p>
                </div>
              </div>
              <div className="card text-center">
                <div className="card-content">
                  <div className="flex items-center justify-center h-12 w-12 mx-auto rounded-md bg-orange-100">
                    <BarChart3 className="h-6 w-6 text-orange-600" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-gray-900">-</h3>
                  <p className="text-sm text-gray-600">Votes Cast</p>
                </div>
              </div>
            </div>
            <div className="mt-8 text-center">
              <Link to="/admin" className="btn btn-primary">
                Go to Admin Dashboard
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="py-12 bg-primary-600">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white">Ready to Vote?</h2>
            <p className="mt-4 text-xl text-primary-100">
              Join thousands of users who trust our secure voting platform
            </p>
            <div className="mt-8 flex items-center justify-center gap-x-6">
              <Link
                to="/register"
                className="btn btn-lg bg-white text-primary-600 hover:bg-gray-50"
              >
                Create Account
              </Link>
              <Link
                to="/login"
                className="btn btn-lg btn-outline text-white border-white hover:bg-white hover:text-primary-600"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
