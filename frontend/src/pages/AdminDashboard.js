import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "react-query";
import {
  Users,
  Vote,
  BarChart3,
  Calendar,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import axios from "axios";

const AdminDashboard = () => {
  const { data: elections } = useQuery("adminElections", () =>
    axios.get("/api/elections?limit=10").then((res) => res.data)
  );

  const { data: users } = useQuery("adminUsers", () =>
    axios.get("/api/users?limit=10").then((res) => res.data)
  );

  const stats = [
    {
      name: "Total Elections",
      value: elections?.total || 0,
      icon: Vote,
      color: "bg-blue-500",
    },
    {
      name: "Active Elections",
      value:
        elections?.elections?.filter((e) => e.status === "active").length || 0,
      icon: Clock,
      color: "bg-green-500",
    },
    {
      name: "Total Users",
      value: users?.total || 0,
      icon: Users,
      color: "bg-purple-500",
    },
    {
      name: "Completed Elections",
      value:
        elections?.elections?.filter((e) => e.status === "completed").length ||
        0,
      icon: CheckCircle,
      color: "bg-indigo-500",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="slide-up">
        <h1 className="text-4xl font-bold text-gray-900 gradient-text">Admin Dashboard</h1>
        <p className="mt-3 text-xl text-gray-600">Comprehensive overview of your voting system</p>
        <div className="mt-4 w-24 h-1 bg-gradient-to-r from-primary-500 to-primary-700 rounded-full"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div 
              key={stat.name} 
              className="card card-hover hover-lift group"
              style={{animationDelay: `${index * 0.1}s`}}
            >
              <div className="card-content">
                <div className="flex items-center">
                  <div className={`p-4 rounded-xl ${stat.color} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="h-7 w-7 text-white" />
                  </div>
                  <div className="ml-5">
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {stat.name}
                    </p>
                    <p className="text-3xl font-bold text-gray-900 group-hover:text-primary-600 transition-colors">
                      {stat.value}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card card-hover">
          <div className="card-header">
            <h2 className="card-title text-2xl">Quick Actions</h2>
            <p className="card-description">Manage your voting system efficiently</p>
          </div>
          <div className="card-content">
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/admin/elections" className="btn btn-primary w-full hover-glow group">
                <Calendar className="h-5 w-5 mr-2 group-hover:rotate-12 transition-transform" />
                Manage Elections
              </Link>
              <Link to="/admin/candidates" className="btn btn-secondary w-full hover-glow group">
                <Users className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                Manage Candidates
              </Link>
              <Link to="/admin/users" className="btn btn-outline w-full hover-glow group">
                <Users className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                Manage Users
              </Link>
              <Link to="/admin/results" className="btn btn-outline w-full hover-glow group">
                <BarChart3 className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                View Reports
              </Link>
            </div>
          </div>
        </div>

        <div className="card card-hover">
          <div className="card-header">
            <h2 className="card-title text-2xl">Recent Elections</h2>
            <p className="card-description">Latest election activities</p>
          </div>
          <div className="card-content">
            {elections?.elections?.length > 0 ? (
              <div className="space-y-4">
                {elections.elections.slice(0, 5).map((election, index) => (
                  <div
                    key={election._id}
                    className="flex items-center justify-between py-3 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors group"
                    style={{animationDelay: `${index * 0.1}s`}}
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
                        {election.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{election.type}</p>
                    </div>
                    <span
                      className={`badge ${
                        election.status === "active"
                          ? "badge-success"
                          : election.status === "completed"
                          ? "badge-primary"
                          : election.status === "draft"
                          ? "badge-secondary"
                          : "badge-error"
                      }`}
                    >
                      {election.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                <p className="text-sm text-gray-500 mt-2">No elections found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="card card-hover">
        <div className="card-header">
          <h2 className="card-title text-2xl">System Status</h2>
          <p className="card-description">Monitor your system health and performance</p>
        </div>
        <div className="card-content">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="flex items-center p-4 rounded-lg bg-gradient-to-r from-success-50 to-success-100 border border-success-200">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-success-500 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-900">Database</p>
                <p className="text-sm text-success-600 font-medium">Connected</p>
              </div>
            </div>

            <div className="flex items-center p-4 rounded-lg bg-gradient-to-r from-success-50 to-success-100 border border-success-200">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-success-500 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-900">API Server</p>
                <p className="text-sm text-success-600 font-medium">Running</p>
              </div>
            </div>

            <div className="flex items-center p-4 rounded-lg bg-gradient-to-r from-success-50 to-success-100 border border-success-200">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-success-500 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-900">Frontend</p>
                <p className="text-sm text-success-600 font-medium">Online</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
