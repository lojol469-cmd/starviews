import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebaseConfig';
import { collection, addDoc, onSnapshot, query, where, serverTimestamp, getDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { FaReply, FaEdit, FaTrash, FaPaperclip, FaPaperPlane, FaMicrophone, FaStop, FaComments, FaTimes, FaImage, FaFileAudio } from 'react-icons/fa';

const Chat = ({ uploadId, user }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [media, setMedia] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [userProfiles, setUserProfiles] = useState({});
  const [showChat, setShowChat] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const chatEndRef = useRef(null);
  const recordingIntervalRef = useRef(null);

  useEffect(() => {
    const q = query(collection(db, 'commentaires'), where('uploadId', '==', uploadId));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const commentsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Trier par date de création
      commentsData.sort((a, b) => {
        if (!a.createdAt || !b.createdAt) return 0;
        return a.createdAt.seconds - b.createdAt.seconds;
      });
      setComments(commentsData);
    });
    return () => unsubscribe();
  }, [uploadId]);

  useEffect(() => {
    const fetchUserProfiles = async () => {
      const profiles = {};
      const uniqueUserIds = new Set(comments.map(comment => comment.userId));
      for (const userId of uniqueUserIds) {
        if (!userProfiles[userId]) {
          const userDoc = await getDoc(doc(db, 'users', userId));
          if (userDoc.exists()) {
            profiles[userId] = userDoc.data();
          }
        }
      }
      setUserProfiles(prev => ({ ...prev, ...profiles }));
    };
    fetchUserProfiles();
  }, [comments, userProfiles]);

  useEffect(() => {
    scrollToBottom();
  }, [comments]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddComment = async () => {
    if (newComment.trim() === '' && !media && !audioUrl) return;

    setIsUploading(true);
    let mediaUrl = '';
    
    try {
      if (media) {
        const storage = getStorage();
        const mediaRef = ref(storage, `media/${Date.now()}_${media.name}`);
        await uploadBytes(mediaRef, media);
        mediaUrl = await getDownloadURL(mediaRef);
      }

      if (audioUrl) {
        mediaUrl = audioUrl;
      }

      if (editingCommentId) {
        await updateDoc(doc(db, 'commentaires', editingCommentId), {
          text: newComment,
          mediaUrl,
          updatedAt: serverTimestamp(),
        });
        setEditingCommentId(null);
      } else {
        await addDoc(collection(db, 'commentaires'), {
          text: newComment,
          uploadId,
          userId: user.uid,
          replyTo,
          mediaUrl,
          createdAt: serverTimestamp(),
        });
      }

      setNewComment('');
      setMedia(null);
      setMediaPreview(null);
      setAudioUrl(null);
      setReplyTo(null);
    } catch (error) {
      console.error('Erreur lors de l\'ajout du commentaire:', error);
      alert('Erreur lors de l\'envoi du commentaire');
    } finally {
      setIsUploading(false);
    }
  };

  const handleEdit = (commentId, text) => {
    setEditingCommentId(commentId);
    setNewComment(text);
  };

  const handleDelete = async (commentId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) {
      await deleteDoc(doc(db, 'commentaires', commentId));
    }
  };

  const handleMediaChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMedia(file);
      
      // Créer un aperçu pour les images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setMediaPreview(reader.result);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const removeMedia = () => {
    setMedia(null);
    setMediaPreview(null);
  };

  const toggleChat = () => {
    setShowChat(!showChat);
  };

  const handleReply = (comment) => {
    setReplyTo(comment.id);
    const userName = userProfiles[comment.userId]?.displayName || 'Utilisateur inconnu';
    const commentPreview = comment.text.split(' ').slice(0, 5).join(' ');
    setNewComment(`@${userName}: "${commentPreview}${comment.text.split(' ').length > 5 ? '...' : ''}" `);
  };

  const cancelReply = () => {
    setReplyTo(null);
    setNewComment('');
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      alert('L\'enregistrement audio n\'est pas supporté sur ce navigateur.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const storage = getStorage();
        const audioRef = ref(storage, `audio/${Date.now()}.webm`);
        await uploadBytes(audioRef, audioBlob);
        const url = await getDownloadURL(audioRef);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Compteur de temps d'enregistrement
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Erreur lors de l\'enregistrement:', error);
      alert('Impossible d\'accéder au microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getReplyToComment = (replyToId) => {
    return comments.find(c => c.id === replyToId);
  };

  return (
    <div className="mt-6">
      <button 
        onClick={toggleChat} 
        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg ${
          showChat 
            ? 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700' 
            : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700'
        }`}
      >
        {showChat ? <FaTimes className="text-lg" /> : <FaComments className="text-lg" />}
        <span>{showChat ? 'Cacher les commentaires' : `Commentaires (${comments.length})`}</span>
      </button>

      {showChat && (
        <div className="mt-6 bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <FaComments className="text-xl" />
                <h3 className="font-bold text-lg">Discussion</h3>
              </div>
              <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-semibold">
                {comments.length} {comments.length > 1 ? 'messages' : 'message'}
              </span>
            </div>
          </div>

          {/* Zone de saisie */}
          {user && (
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              {/* Indicateur de réponse */}
              {replyTo && (
                <div className="mb-3 p-3 bg-blue-50 border-l-4 border-blue-500 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm">
                    <FaReply className="text-blue-500" />
                    <span className="text-gray-700">
                      Répondre à <strong>{userProfiles[getReplyToComment(replyTo)?.userId]?.displayName}</strong>
                    </span>
                  </div>
                  <button onClick={cancelReply} className="text-gray-500 hover:text-red-500 transition-colors">
                    <FaTimes />
                  </button>
                </div>
              )}

              {/* Indicateur d'édition */}
              {editingCommentId && (
                <div className="mb-3 p-3 bg-yellow-50 border-l-4 border-yellow-500 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm">
                    <FaEdit className="text-yellow-600" />
                    <span className="text-gray-700">Mode édition</span>
                  </div>
                  <button onClick={() => {setEditingCommentId(null); setNewComment('');}} className="text-gray-500 hover:text-red-500 transition-colors">
                    <FaTimes />
                  </button>
                </div>
              )}

              {/* Preview média */}
              {mediaPreview && (
                <div className="mb-3 relative inline-block">
                  <img src={mediaPreview} alt="Preview" className="h-20 rounded-lg" />
                  <button 
                    onClick={removeMedia}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                  >
                    <FaTimes className="text-xs" />
                  </button>
                </div>
              )}

              {/* Preview audio */}
              {audioUrl && (
                <div className="mb-3 p-3 bg-green-50 rounded-lg flex items-center gap-3">
                  <FaFileAudio className="text-green-600 text-xl" />
                  <span className="text-sm text-gray-700">Audio enregistré</span>
                  <button onClick={() => setAudioUrl(null)} className="ml-auto text-red-500 hover:text-red-600">
                    <FaTimes />
                  </button>
                </div>
              )}

              {/* Enregistrement en cours */}
              {isRecording && (
                <div className="mb-3 p-3 bg-red-50 rounded-lg flex items-center gap-3 animate-pulse">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-red-600">Enregistrement... {formatTime(recordingTime)}</span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                  placeholder="Écrivez votre commentaire..."
                  className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all duration-300 outline-none"
                  disabled={isUploading}
                />
                
                <div className="flex gap-2">
                  {/* Bouton pièce jointe */}
                  <label className="cursor-pointer flex items-center justify-center w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all duration-300 transform hover:scale-110">
                    <FaPaperclip className="text-gray-600 text-lg" />
                    <input
                      type="file"
                      onChange={handleMediaChange}
                      className="hidden"
                      accept="image/*,audio/*"
                      disabled={isUploading}
                    />
                  </label>

                  {/* Bouton micro */}
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`flex items-center justify-center w-12 h-12 rounded-xl transition-all duration-300 transform hover:scale-110 ${
                      isRecording 
                        ? 'bg-gradient-to-r from-red-500 to-red-600 text-white animate-pulse' 
                        : 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700'
                    }`}
                    disabled={isUploading}
                  >
                    {isRecording ? <FaStop className="text-lg" /> : <FaMicrophone className="text-lg" />}
                  </button>

                  {/* Bouton envoyer */}
                  <button
                    onClick={handleAddComment}
                    disabled={isUploading || (newComment.trim() === '' && !media && !audioUrl)}
                    className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl transition-all duration-300 transform hover:scale-110 hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {isUploading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <FaPaperPlane className="text-lg" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Liste des commentaires */}
          <div className="h-96 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gradient-to-b from-gray-50 to-white">
            {comments.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <FaComments className="text-6xl mb-4 opacity-20" />
                <p className="text-lg font-medium">Aucun commentaire pour le moment</p>
                <p className="text-sm">Soyez le premier à commenter !</p>
              </div>
            ) : (
              comments.map(comment => {
                const isOwnComment = comment.userId === user?.uid;
                const replyToComment = comment.replyTo ? getReplyToComment(comment.replyTo) : null;

                return (
                  <div 
                    key={comment.id} 
                    className={`flex gap-3 ${isOwnComment ? 'flex-row-reverse' : 'flex-row'} animate-slide-in`}
                  >
                    {/* Avatar */}
                    <img
                      src={userProfiles[comment.userId]?.profilePhotoUrl || 'default-profile.png'}
                      alt="Profile"
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-200 flex-shrink-0"
                    />

                    {/* Bulle de message */}
                    <div className={`flex-1 max-w-[75%] ${isOwnComment ? 'items-end' : 'items-start'} flex flex-col`}>
                      {/* Nom et heure */}
                      <div className={`flex items-center gap-2 mb-1 ${isOwnComment ? 'flex-row-reverse' : 'flex-row'}`}>
                        <p className="text-xs font-semibold text-gray-700">
                          {userProfiles[comment.userId]?.displayName || 'Utilisateur inconnu'}
                        </p>
                        <p className="text-xs text-gray-400">
                          {comment.createdAt ? new Date(comment.createdAt.seconds * 1000).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : 'À l\'instant'}
                        </p>
                      </div>

                      {/* Indicateur de réponse */}
                      {replyToComment && (
                        <div className={`text-xs mb-2 p-2 bg-gray-100 rounded-lg ${isOwnComment ? 'ml-auto' : ''}`}>
                          <p className="text-gray-500 flex items-center gap-1">
                            <FaReply className="text-blue-500" />
                            <span>Réponse à <strong>{userProfiles[replyToComment.userId]?.displayName}</strong></span>
                          </p>
                        </div>
                      )}

                      {/* Contenu du message */}
                      <div className={`p-4 rounded-2xl shadow-md ${
                        isOwnComment 
                          ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-tr-sm' 
                          : 'bg-white text-gray-800 rounded-tl-sm'
                      }`}>
                        <p className="text-sm whitespace-pre-wrap break-words">{comment.text}</p>

                        {/* Média */}
                        {comment.mediaUrl && (
                          <div className="mt-3">
                            {comment.mediaUrl.includes('audio') ? (
                              <audio controls src={comment.mediaUrl} className="w-full max-w-xs" />
                            ) : (
                              <img
                                src={comment.mediaUrl}
                                alt="Media"
                                className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                                style={{ maxHeight: '200px' }}
                                onClick={() => window.open(comment.mediaUrl, '_blank')}
                              />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className={`flex items-center gap-3 mt-2 text-xs ${isOwnComment ? 'flex-row-reverse' : 'flex-row'}`}>
                        <button
                          onClick={() => handleReply(comment)}
                          className="flex items-center gap-1 text-blue-500 hover:text-blue-600 transition-colors font-medium"
                        >
                          <FaReply />
                          <span>Répondre</span>
                        </button>

                        {isOwnComment && (
                          <>
                            <button
                              onClick={() => handleEdit(comment.id, comment.text)}
                              className="flex items-center gap-1 text-yellow-500 hover:text-yellow-600 transition-colors font-medium"
                            >
                              <FaEdit />
                              <span>Modifier</span>
                            </button>
                            <button
                              onClick={() => handleDelete(comment.id)}
                              className="flex items-center gap-1 text-red-500 hover:text-red-600 transition-colors font-medium"
                            >
                              <FaTrash />
                              <span>Supprimer</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #3b82f6, #2563eb);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #2563eb, #1d4ed8);
        }
      `}</style>
    </div>
  );
};

export default Chat;