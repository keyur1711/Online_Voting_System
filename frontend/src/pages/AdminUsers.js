import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import {
  Plus,
  Edit,
  Trash2,
  Mail,
  Phone,
  CheckCircle,
  XCircle,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const AdminUsers = () => {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    dateOfBirth: "",
    role: "voter",
  });

  // Fetch users
  const { data: usersData, isLoading } = useQuery(
    ["users", selectedRole, searchTerm],
    () => {
      const params = new URLSearchParams();
      if (selectedRole) params.append("role", selectedRole);
      if (searchTerm) params.append("search", searchTerm);
      return axios
        .get(`/api/users?${params.toString()}`)
        .then((res) => res.data);
    },
    {
      onError: (error) => {
        toast.error("Failed to fetch users");
      },
    }
  );

  // Create/Update user mutation
  const userMutation = useMutation(
    (userData) => {
      if (editingUser) {
        return axios.put(`/api/users/${editingUser._id}`, userData);
      } else {
        return axios.post("/api/users", userData);
      }
    },
    {
      onSuccess: () => {
        toast.success(
          editingUser
            ? "User updated successfully!"
            : "User created successfully!"
        );
        queryClient.invalidateQueries("users");
        setShowModal(false);
        resetForm();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to save user");
      },
    }
  );

  // Delete user mutation
  const deleteMutation = useMutation(
    (userId) => axios.delete(`/api/users/${userId}`),
    {
      onSuccess: () => {
        toast.success("User deleted successfully!");
        queryClient.invalidateQueries("users");
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to delete user");
      },
    }
  );

  // Update user role mutation
  const roleMutation = useMutation(
    ({ userId, role }) => axios.put(`/api/users/${userId}/role`, { role }),
    {
      onSuccess: () => {
        toast.success("User role updated successfully!");
        queryClient.invalidateQueries("users");
      },
      onError: (error) => {
        toast.error(
          error.response?.data?.message || "Failed to update user role"
        );
      },
    }
  );

  // Verify user mutation
  const verifyMutation = useMutation(
    (userId) => axios.put(`/api/users/${userId}/verify`),
    {
      onSuccess: () => {
        toast.success("User verified successfully!");
        queryClient.invalidateQueries("users");
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to verify user");
      },
    }
  );

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      dateOfBirth: "",
      role: "voter",
    });
    setEditingUser(null);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      address: user.address || "",
      dateOfBirth: user.dateOfBirth
        ? new Date(user.dateOfBirth).toISOString().slice(0, 10)
        : "",
      role: user.role,
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    userMutation.mutate(formData);
  };

  const handleDelete = (userId) => {
    if (window.confirm("Are you sure you want to delete this user?")) {
      deleteMutation.mutate(userId);
    }
  };

  const handleRoleChange = (userId, newRole) => {
    if (
      window.confirm(
        `Are you sure you want to change this user's role to ${newRole}?`
      )
    ) {
      roleMutation.mutate({ userId, role: newRole });
    }
  };

  const handleVerify = (userId) => {
    verifyMutation.mutate(userId);
  };


  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="slide-up">
          <h1 className="text-4xl font-bold text-gray-900 gradient-text">Users Management</h1>
          <p className="mt-3 text-xl text-gray-600">
            Manage user accounts and permissions efficiently
          </p>
          <div className="mt-4 w-24 h-1 bg-gradient-to-r from-primary-500 to-primary-700 rounded-full"></div>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn btn-primary hover-glow group"
        >
          <Plus className="h-5 w-5 mr-2 group-hover:rotate-90 transition-transform duration-300" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="card card-hover">
        <div className="card-header">
          <h3 className="card-title text-lg">Search & Filter</h3>
          <p className="card-description">Find users quickly with advanced filters</p>
        </div>
        <div className="card-content">
          <div className="flex flex-col sm:flex-row items-start sm:items-end space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Search Users
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input w-full focus-ring"
                placeholder="Search by name or email..."
              />
            </div>
            <div className="sm:w-48">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Filter by Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="input w-full focus-ring"
              >
                <option value="">All Roles</option>
                <option value="admin">Admin</option>
                <option value="voter">Voter</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <div className="px-3 py-2 bg-primary-100 text-primary-800 rounded-lg font-medium">
                {(Array.isArray(usersData?.users) ? usersData.users.length : 0)} users
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card card-hover">
        <div className="card-content p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {(Array.isArray(usersData?.users) ? usersData.users : []).map((user, index) => (
                  <tr key={user._id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all duration-200 group">
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-12 w-12">
                          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
                            <div className="h-6 w-6 text-primary-600 font-bold text-lg">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                            {user.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <span
                        className={`badge ${
                          user.role === "admin" ? "badge-error" : "badge-primary"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {user.isVerified ? (
                          <span className="flex items-center text-success-600 text-sm font-medium">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Verified
                          </span>
                        ) : (
                          <span className="flex items-center text-error-600 text-sm font-medium">
                            <XCircle className="h-4 w-4 mr-1" />
                            Unverified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500">
                      <div className="space-y-1">
                        {user.phone && (
                          <div className="flex items-center">
                            <Phone className="h-3 w-3 mr-1" />
                            {user.phone}
                          </div>
                        )}
                        <div className="flex items-center">
                          <Mail className="h-3 w-3 mr-1" />
                          {user.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="text-primary-600 hover:text-primary-900 hover:scale-110 transition-transform duration-200"
                          title="Edit User"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(user._id)}
                          className="text-error-600 hover:text-error-900 hover:scale-110 transition-transform duration-200"
                          title="Delete User"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        {!user.isVerified && (
                          <button
                            onClick={() => handleVerify(user._id)}
                            className="text-success-600 hover:text-success-900 hover:scale-110 transition-transform duration-200"
                            title="Verify User"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <select
                          value={user.role}
                          onChange={(e) =>
                            handleRoleChange(user._id, e.target.value)
                          }
                          className="text-xs border rounded-lg px-2 py-1 focus-ring"
                        >
                          <option value="voter">Voter</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-strong scale-in">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-900 gradient-text">
                  {editingUser ? "Edit User" : "Add New User"}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600 hover:scale-110 transition-all duration-200"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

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
                      placeholder="Enter full name"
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
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          dateOfBirth: e.target.value,
                        })
                      }
                      className="input w-full focus-ring"
                    />
                  </div>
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

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Role *
                  </label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                    className="input w-full focus-ring"
                  >
                    <option value="voter">Voter</option>
                    <option value="admin">Admin</option>
                  </select>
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
                    disabled={userMutation.isLoading}
                    className="btn btn-primary hover-glow"
                  >
                    {userMutation.isLoading ? (
                      <div className="flex items-center">
                        <div className="loading-spinner-sm mr-2"></div>
                        Saving...
                      </div>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Save User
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

export default AdminUsers;
