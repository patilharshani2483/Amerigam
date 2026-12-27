import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { postApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Post } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Sheet } from '../common/Sheet';
import { SmartImage } from '../common/SmartImage';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { absoluteUrl } from '../../utils/format';

/** "Share Preview": post preview, send to Amerigam contacts, or share out to other apps. */
export function ShareSheet({ open, onClose, post }: { open: boolean; onClose: () => void; post: Post }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const url = absoluteUrl(`/post/${post.id}`);
  const text = `${post.author.displayName} on Amerigam: ${post.content.slice(0, 120)}`;
  // WhatsApp: full details, link last so WhatsApp attaches the preview card (photo, author, text)
  const body = post.content.trim();
  const waText = [`*${post.author.displayName}* (@${post.author.username}) on Amerigam`, body.length > 600 ? `${body.slice(0, 599)}…` : body, url].filter(Boolean).join('\n\n');

  const contacts = useQuery({ queryKey: ['contacts', dq], queryFn: () => userApi.contacts(dq), enabled: open && !!user });
  const send = useMutation({
    mutationFn: (username: string) => postApi.share(post.id, username),
    onSuccess: (_r, username) => {
      toast.show(`Sent to @${username}`, 'success');
      onClose();
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Could not send', 'error'),
  });

  const external = [
    { icon: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(waText)}` },
    { icon: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/', copy: true },
    { icon: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { icon: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  ];

  const more = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Amerigam', text, url });
      } catch {
        /* dismissed */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.show('Link copied', 'success');
    }
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <div className="share">
        {post.imageUrl ? (
          <SmartImage src={post.imageUrl} alt="Post preview" className="share__preview" />
        ) : (
          <div className="share__preview share__preview--text">
            <p className="prewrap">{post.content}</p>
          </div>
        )}
        <h3 className="share__title">Share Pin link</h3>
        {user ? (
          <div className="share__people no-scrollbar">
            {(contacts.data ?? []).map((c) => (
              <button key={c.id} className="share__person" disabled={send.isPending} onClick={() => send.mutate(c.username)}>
                <Avatar src={c.avatarUrl} name={c.displayName} size={60} />
                <span>{c.displayName}</span>
              </button>
            ))}
            {searching ? (
              <div className="share__search">
                <input className="input" autoFocus placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people to share with" />
              </div>
            ) : (
              <button className="share__person" onClick={() => setSearching(true)}>
                <span className="share__icon-tile">
                  <Icon name="user-plus" size={30} stroke={1.3} />
                </span>
                <span>Search</span>
              </button>
            )}
          </div>
        ) : (
          <button className="btn btn--surface" onClick={() => navigate('/login')}>
            Sign in to send to friends
          </button>
        )}
        <div className="share__apps no-scrollbar">
          {external.map((a) => (
            <a
              key={a.label}
              href={a.href}
              target="_blank"
              rel="noopener noreferrer"
              className="share__app"
              onClick={() => {
                if (a.copy) {
                  void navigator.clipboard.writeText(url);
                  toast.show('Link copied — paste it in Instagram', 'info');
                }
              }}
            >
              <span className="share__app-tile">
                <Icon name={a.icon} size={30} />
              </span>
              <span>{a.label}</span>
            </a>
          ))}
          <button className="share__app" onClick={() => void more()}>
            <span className="share__app-tile share__app-tile--muted">
              <Icon name="more-h" size={26} />
            </span>
            <span>More</span>
          </button>
        </div>
      </div>
    </Sheet>
  );
}
