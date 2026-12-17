import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { addPostComment, createPost, togglePostLike } from "@/app/module-actions";
import DeviceMedia from "@/components/DeviceMedia";

export default async function PostsPage() {
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("posts")
    .select("id,user_id,body,image_url,created_at,profiles(name),post_likes(user_id),post_comments(id,body,profiles(name))")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(30);
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <ModulePage active="/posts" title="Posts" description="Share updates with the MUDZI community.">
      <form className="auth-form" action={createPost} encType="multipart/form-data">
        <div className="field"><label htmlFor="body">What is happening?</label><textarea id="body" name="body" rows="4" required /></div>
        <div className="field"><label htmlFor="media">Photo or video</label><input id="media" name="media" type="file" accept="image/*,video/*" /></div>
        <div className="field"><label htmlFor="visibility">Visibility</label><select id="visibility" name="visibility"><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="only_me">Only me</option></select></div>
        <button className="btn" type="submit">Publish</button>
      </form>
      <div className="post-feed" style={{ marginTop: "2rem" }}>
        {posts?.map((post) => {
          const imageUrl = post.image_url
            ? supabase.storage.from("post-media").getPublicUrl(post.image_url).data.publicUrl
            : null;
          const liked = post.post_likes?.some((like) => like.user_id === user.id);
          return (
            <article className="post-card" key={post.id}>
              <h3>{post.profiles?.name || "MUDZI member"}</h3>
              <p>{post.body}</p>
              {imageUrl && <DeviceMedia src={imageUrl} storageKey={post.image_url} kind={/\.(mp4|webm)$/i.test(post.image_url) ? "video" : "image"} alt="" />}
              <div className="button-row">
                <form action={togglePostLike}><input type="hidden" name="post_id" value={post.id} /><button className="btn secondary" type="submit">{liked ? "Unlike" : "Like"} · {post.post_likes?.length || 0}</button></form>
              </div>
              <div className="comments">
                {post.post_comments?.map((comment) => <p key={comment.id}><strong>{comment.profiles?.name || "Member"}:</strong> {comment.body}</p>)}
                <form action={addPostComment} className="comment-form"><input type="hidden" name="post_id" value={post.id} /><input name="body" placeholder="Write a comment..." required /><button className="btn" type="submit">Comment</button></form>
              </div>
            </article>
          );
        })}
      </div>
    </ModulePage>
  );
}
