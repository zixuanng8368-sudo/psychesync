"use client";

import { createClient } from "@/utils/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

export default function FeedbackForm() {
  const supabase = createClient();
  const [newPost, setNewPost] = useState({ title: "", description: "" });

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    const {error} = await supabase.from("feedback").insert(newPost).single()
    if(error) {
        toast.error("Error adding feedback: " + error.message)
    }
    setNewPost({title: "", description: ""})
  }
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 border-2 p-5 mt-2 mx-auto border-black bg-background rounded-xl w-full">
      <div>
        <label htmlFor="feedback-title">Feedback Title: </label>
        <input
          id="feedback-title"
          placeholder="Your Feedback title"
          onChange={(e) => setNewPost((prev) => ({...prev, title: e.target.value}))}
          className="px-3 py-2 bg-background border border-input rounded-md outline-none text-sm focus:ring-2 focus:ring-primary"
        />
      </div>
      <div>
        <label htmlFor="feedback-description">Feedback Description: </label>
        <textarea
          id="feedback-descripiton"
          placeholder="Add your description about the feedback here"
          onChange={(e) => setNewPost((prev) => ({...prev, description: e.target.value}))}
          className="px-3 py-2 bg-background border border-input rounded-md outline-none text-sm focus:ring-2 focus:ring-primary"
          rows={3}
        />
      </div>
      <div>
        <button
          type="submit"
          className="bg-amber-300 p-3 rounded-xl shadow-md outline-none hover:cursor-pointer"
        >
          Sumbit Feedback
        </button>
      </div>
      <pre>{JSON.stringify(newPost, null, 2)}</pre>
    </form>
  );
}
