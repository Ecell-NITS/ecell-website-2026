/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-floating-promises, @typescript-eslint/no-unsafe-argument */
// src/components/Dashboard/EditProfileClient.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiUser, FiArrowLeft } from "react-icons/fi";
import Image from "next/image";
import api from "@/lib/axios";
import apiBase from "@/lib/api";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  github: string;
  bio: string;
  role: string;
  department?: string | null;
}

interface EditProfileClientProps {
  initialUser: User | null;
}

export function EditProfileClient({ initialUser }: EditProfileClientProps) {
  const router = useRouter();
  const [first_name, setName] = useState(initialUser?.name ?? "");
  const [nameInput, setNameInput] = useState("");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  // Removed unused: post, setPost
  const [bio, setBio] = useState(initialUser?.bio ?? "");
  const [facebook, setFacebook] = useState(initialUser?.facebook ?? "");
  const [instagram, setInstagram] = useState(initialUser?.instagram ?? "");
  const [linkedin, setLinkedin] = useState(initialUser?.linkedin ?? "");
  const [github, setGithub] = useState(initialUser?.github ?? "");
  const [picture, setPicture] = useState(initialUser?.picture ?? "");
  const [department, setDepartment] = useState(initialUser?.department ?? "");
  const { refreshUser } = useAuth();
  const { user } = useAuth();
  // Removed unused: isAdmin
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get("/auth/me");
        const user = res.data.data.user;

        setName(user.name ?? "");
        setNameInput(user.name ?? "");
        setEmail(user.email ?? "");
        setBio(user.bio ?? "");
        setFacebook(user.facebook ?? "");
        setInstagram(user.instagram ?? "");
        setLinkedin(user.linkedin ?? "");
        setGithub(user.github ?? "");
        setPicture(user.picture ?? "");
        setDepartment(user.department ?? "");
      } catch {
        toast.error("Failed to load profile");
      }
    };

    fetchUser();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      let pictureUrl = picture;
      if (selectedFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append("image", selectedFile);
        const uploadRes = await apiBase.post<{
          data?: { url?: string };
          url?: string;
        }>("/api/upload/image", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        pictureUrl = uploadRes.data?.data?.url ?? uploadRes.data?.url ?? "";
        setUploadingImage(false);
      }
      const payload: Record<string, string> = {
        name: nameInput,
        department,
        bio,
        facebook,
        instagram,
        linkedin,
        github,
      };
      if (pictureUrl) payload.picture = pictureUrl;
      await api.patch("/auth/edit-profile", payload);

      await refreshUser();
      setName(nameInput);
      toast.success("Profile updated successfully");
      router.push("/dashboard");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message ?? "Failed to update profile");
    } finally {
      setIsSaving(false);
      setUploadingImage(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    setSelectedFile(file);

    // preview
    const url = URL.createObjectURL(file);
    setPreview(url);
  };

  return (
    <>
      {/* Banner Section */}
      <section className="relative overflow-hidden px-6 pt-32 pb-12 lg:px-8">
        <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-full w-full max-w-7xl -translate-x-1/2">
          <div className="absolute top-[-10%] right-[-10%] h-[40%] w-[40%] rounded-full bg-blue-600/10 blur-[120px]"></div>
        </div>

        <div className="mx-auto max-w-4xl animate-[fadeIn_0.5s_ease-out_forwards] opacity-0">
          <div className="flex items-center justify-end rounded-3xl backdrop-blur-md md:justify-between md:border md:border-white/10 md:bg-white/5 md:p-8">
            <div className="flex items-center gap-4">
              <div className="hidden size-12 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-500/20 md:flex">
                <FiUser className="size-6 text-white" />
              </div>
              <div>
                <h1 className="hidden text-3xl font-bold tracking-tight text-white md:block">
                  Profile Settings
                </h1>
                <p className="hidden text-gray-400 md:block">
                  Update your personal information and presence.
                </p>
              </div>
            </div>
            <button
              onClick={() => router.back()}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-6 py-2.5 font-semibold transition-all hover:bg-white/20"
            >
              <FiArrowLeft className="size-5" />
              Back
            </button>
          </div>
        </div>
      </section>

      {/* Profile Form Section */}
      <section className="px-6 pb-24 lg:px-8">
        <div className="mx-auto max-w-4xl animate-[fadeIn_0.5s_ease-out_0.1s_forwards] opacity-0">
          <form
            className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-md"
            onSubmit={handleSubmit}
          >
            <div className="border-b border-white/10 p-8 md:p-12">
              <div className="mb-12 flex flex-col items-center justify-center">
                <div className="group relative cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="profile-upload"
                    onChange={handleImageChange}
                  />

                  <label htmlFor="profile-upload">
                    <div className="size-36 overflow-hidden rounded-full border-4 border-blue-500 bg-[#111722] shadow-[0_0_30px_rgba(59,130,246,0.5)] transition-transform hover:scale-105">
                      <Image
                        alt="Profile"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        src={
                          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- intentional: empty string "" must fall through to default
                          preview ||
                          picture ||
                          "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"
                        }
                        width={144}
                        height={144}
                      />
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="material-symbols-outlined text-3xl text-blue-500">
                        photo_camera
                      </span>
                    </div>
                  </label>
                </div>

                <h3 className="mt-6 text-xl font-bold text-white">
                  {first_name || "User Name"}
                </h3>
                <p className="mt-1 text-sm font-medium tracking-widest text-blue-400 uppercase">
                  {user?.email ?? ""}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div className="space-y-3">
                  <label
                    className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                    htmlFor="fullName"
                  >
                    Full Name
                  </label>
                  <input
                    className="block w-full rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-white transition-all placeholder:text-gray-600 focus:border-blue-500 focus:bg-white/10 focus:outline-none"
                    id="fullName"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                  />
                </div>
                <div className="space-y-3 md:col-span-1">
                  {/* Email is read-only */}
                  <label
                    className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                    htmlFor="email"
                  >
                    Email
                  </label>
                  <input
                    className="block w-full rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-white transition-all placeholder:text-gray-600 focus:border-blue-500 focus:bg-white/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    id="email"
                    type="email"
                    value={email}
                    disabled
                  />
                </div>
                {/* <div className="space-y-3 md:col-span-1">
                  <label
                    className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                    htmlFor="position"
                  >
                    Position
                  </label>
                  <input
                    className="block w-full rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-white transition-all placeholder:text-gray-600 focus:border-blue-500 focus:bg-white/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    id="position"
                    type="text"
                    value={post}
                    placeholder={isAdmin ? "Enter position" : "No permission"}
                    onChange={(e) => setPost(e.target.value)}
                    disabled={!isAdmin}
                  />
                </div> */}
                <div className="space-y-3 md:col-span-2">
                  <label
                    className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                    htmlFor="department"
                  >
                    Department
                  </label>
                  <select
                    className="block w-full rounded-2xl border border-white/10 bg-[#111722] px-6 py-4 text-white transition-all focus:border-blue-500 focus:bg-white/10 focus:outline-none"
                    id="department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  >
                    <option value="">Not selected</option>
                    {DEPARTMENTS.map((code) => (
                      <option key={code} value={code}>
                        {code} — {DEPARTMENT_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3 md:col-span-2">
                  <label
                    className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                    htmlFor="about"
                  >
                    About Me
                  </label>
                  <textarea
                    className="block w-full rounded-2xl border border-white/10 bg-white/5 px-6 py-4 leading-relaxed text-white transition-all placeholder:text-gray-600 focus:border-blue-500 focus:bg-white/10 focus:outline-none"
                    id="about"
                    value={bio}
                    rows={5}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="p-8 md:p-12">
              <h4 className="mb-8 flex items-center gap-3 text-lg font-bold tracking-widest text-blue-400 uppercase">
                <span className="material-symbols-outlined text-xl">share</span>
                Social Presence
              </h4>
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {[
                  {
                    id: "facebook",
                    label: "Facebook",
                    value: facebook,
                    setter: setFacebook,
                  },
                  {
                    id: "instagram",
                    label: "Instagram",
                    value: instagram,
                    setter: setInstagram,
                  },
                  {
                    id: "github",
                    label: "GitHub",
                    value: github,
                    setter: setGithub,
                  },
                  {
                    id: "linkedin",
                    label: "LinkedIn",
                    value: linkedin,
                    setter: setLinkedin,
                  },
                ].map((social) => (
                  <div key={social.id} className="space-y-3">
                    <label
                      className="text-xs font-bold tracking-widest text-gray-500 uppercase"
                      htmlFor={social.id}
                    >
                      {social.label} URL
                    </label>
                    <input
                      className="block w-full rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-white transition-all placeholder:text-gray-600 focus:border-blue-500 focus:bg-white/10 focus:outline-none"
                      id={social.id}
                      type="url"
                      value={social.value}
                      onChange={(e) => social.setter(e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-12 flex flex-col-reverse justify-end gap-4 border-t border-white/5 pt-10 md:flex-row">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="rounded-2xl border border-white/10 px-8 py-3.5 font-bold text-gray-400 transition-all hover:bg-white/5 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-10 py-3.5 font-bold text-white shadow-xl shadow-blue-500/20 transition-all hover:scale-[1.02] hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  type="submit"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      {uploadingImage ? "Uploading image..." : "Saving..."}
                    </div>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">
                        save
                      </span>
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      <style jsx global>{`
        .material-symbols-outlined {
          font-variation-settings:
            "FILL" 0,
            "wght" 400,
            "GRAD" 0,
            "opsz" 24;
        }
      `}</style>
    </>
  );
}
