import React, { useEffect, useState, useRef } from 'react';
import { db } from '../firebaseConfig';
import { collection, onSnapshot, query, where, getDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { FaList, FaArrowsAltH, FaStar, FaPlay, FaPause, FaTimes, FaExpand } from 'react-icons/fa';
import VideoComponent from './VideoComponent';
import Chat from './Chat';
import CommentCount from './CommentCount';
import Cadran from './Cadran';
import Map from './Map';
import Notification from './Notification';
import './Home.css';

const Home = () => {
  const [uploads, setUploads] = useState([]);
  const [filteredUploads, setFilteredUploads] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const itemsPerSlide = 3;
  const [expandedItems, setExpandedItems] = useState({});
  const [bannerIndex, setBannerIndex] = useState(0);
  const [user, setUser] = useState(null);
  const [follows, setFollows] = useState({});
  const [userProfiles, setUserProfiles] = useState({});
  const [likedUploads, setLikedUploads] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [currentUpload, setCurrentUpload] = useState(null);
  const [colors] = useState({ bg: 'bg-gradient-to-br from-gray-50 to-gray-100', text: 'text-gray-800' });
  const [showContent, setShowContent] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [userLocations, setUserLocations] = useState({});
  const [playingVideo, setPlayingVideo] = useState(null);
  const [fullscreenVideo, setFullscreenVideo] = useState(null);
  const videoRefs = useRef({});

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  useEffect(() => {
    if (user) {
      const fetchFollows = async () => {
        const q = query(collection(db, 'engagements'), where('userId', '==', user.uid));
        onSnapshot(q, (snapshot) => {
          const followsData = {};
          snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.type === 'follow') {
              followsData[data.followedUserId] = true;
            }
          });
          setFollows(followsData);
        });
      };
      fetchFollows();
    }
  }, [user]);

  useEffect(() => {
    const q = collection(db, 'uploads');
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const uploadsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUploads(uploadsData);
      filterUploads(uploadsData);
    });
    return () => unsubscribe();
  }, [follows]);

  useEffect(() => {
    const interval = setInterval(() => {
      setBannerIndex(prevIndex => (prevIndex + 1) % uploads.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [uploads]);

  const filterUploads = (uploadsData) => {
    const filtered = uploadsData.filter(upload =>
      upload.userId === user?.uid || follows[upload.userId]
    );
    setFilteredUploads(filtered);
    fetchUserProfiles(filtered);
  };

  const fetchUserProfiles = async (uploads) => {
    const profiles = {};
    const promises = uploads.map(async (upload) => {
      if (!userProfiles[upload.userId]) {
        const userDoc = await getDoc(doc(db, 'users', upload.userId));
        if (userDoc.exists()) {
          profiles[upload.userId] = {
            displayName: userDoc.data().displayName,
            profilePhotoUrl: userDoc.data().profilePhotoUrl
          };
        }
      }
    });
    await Promise.all(promises);
    setUserProfiles(prev => ({ ...prev, ...profiles }));
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    if (term === '') {
      setFilteredUploads(uploads);
    } else {
      const lowerTerm = term.toLowerCase();
      const filtered = uploads.filter(upload => {
        const title = upload.title?.toLowerCase() || '';
        const description = upload.description?.toLowerCase() || '';
        return title.includes(lowerTerm) || description.includes(lowerTerm);
      });
      setFilteredUploads(filtered);
    }
  };

  const toggleDetails = (id) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleLike = async (upload) => {
    if (!user) return;

    const docRef = doc(db, 'uploads', upload.id);
    const currentLikes = likedUploads[upload.id];

    if (currentLikes) {
      await updateDoc(docRef, { likes: increment(-1) });
      setLikedUploads(prev => ({ ...prev, [upload.id]: false }));
    } else {
      await updateDoc(docRef, { likes: increment(1) });
      setLikedUploads(prev => ({ ...prev, [upload.id]: true }));
    }

    const updatedLikes = { ...likedUploads, [upload.id]: !currentLikes };
    setLikedUploads(updatedLikes);
    sessionStorage.setItem('likedUploads', JSON.stringify(updatedLikes));
  };

  useEffect(() => {
    const storedLikes = sessionStorage.getItem('likedUploads');
    if (storedLikes) {
      setLikedUploads(JSON.parse(storedLikes));
    }
  }, []);

  const openShareModal = (upload) => {
    setCurrentUpload(upload);
    setShowModal(true);
  };

  const shareLink = (platform) => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(currentUpload.title);
    let shareUrl = '';

    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
        break;
      case 'instagram':
        alert('Le partage Instagram n\'est pas supporté via le web.');
        return;
      case 'whatsapp':
        shareUrl = `https://api.whatsapp.com/send?text=${text} ${url}`;
        break;
      case 'tiktok':
        alert('Le partage TikTok n\'est pas supporté via le web.');
        return;
      default:
        return;
    }

    window.open(shareUrl, '_blank');
  };

  const renderSocialButtons = (upload) => (
    <div className="flex space-x-3 mt-3">
      <button 
        onClick={() => openShareModal(upload)} 
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-md hover:shadow-lg"
      >
        <i className="fas fa-share"></i>
        <span className="text-sm font-medium">Partager</span>
      </button>
    </div>
  );

  useEffect(() => {
    if (user) {
      const fetchLocations = async () => {
        const locations = {};

        navigator.geolocation.getCurrentPosition(
          (position) => {
            locations[user.uid] = [position.coords.latitude, position.coords.longitude];
            setUserLocations(prev => ({ ...prev, ...locations }));
          },
          (error) => {
            console.error("Erreur d'obtention de la localisation de l'utilisateur :", error);
          }
        );

        for (const followedUserId in follows) {
          if (follows[followedUserId]) {
            const userDocRef = doc(db, 'users', followedUserId);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              if (userData.location) {
                locations[followedUserId] = userData.location;
                setUserLocations(prev => ({ ...prev, ...locations }));
              }
            }
          }
        }
      };

      fetchLocations();

      const watchId = navigator.geolocation.watchPosition((position) => {
        const location = [position.coords.latitude, position.coords.longitude];
        const userDocRef = doc(db, 'users', user.uid);
        updateDoc(userDocRef, { location });
        setUserLocations(prev => ({ ...prev, [user.uid]: location }));
      });

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [user, follows]);

  const handleBannerClick = (upload) => {
    setCurrentUpload(upload);
    setShowContent(true);
    if (upload.videoUrl) {
      setVideoUrl(upload.videoUrl);
    }
  };

  const toggleVideoPlay = (uploadId) => {
    if (playingVideo === uploadId) {
      setPlayingVideo(null);
    } else {
      setPlayingVideo(uploadId);
    }
  };

  const toggleFullscreen = (uploadId) => {
    if (fullscreenVideo === uploadId) {
      setFullscreenVideo(null);
    } else {
      setFullscreenVideo(uploadId);
    }
  };

  const renderVerticalList = () => {
    return filteredUploads.map(upload => (
      <div 
        key={upload.id} 
        className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <img
              src={userProfiles[upload.userId]?.profilePhotoUrl || 'default-profile.png'}
              alt="Profile"
              className="w-12 h-12 rounded-full object-cover ring-2 ring-red-500 ring-offset-2"
            />
            <div>
              <p className="font-semibold text-gray-800">{userProfiles[upload.userId]?.displayName || 'Inconnu'}</p>
              <p className="text-xs text-gray-500">Il y a quelques instants</p>
            </div>
          </div>
          <CommentCount uploadId={upload.id} />
        </div>

        <h2 className="font-bold text-xl mb-2 text-gray-900">{upload.title}</h2>
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">{upload.description}</p>

        {/* Media Container */}
        <div className="relative mb-4 rounded-xl overflow-hidden bg-gray-100">
          {upload.videoUrl && (
            <div className="relative aspect-video">
              <VideoComponent videoUrl={upload.videoUrl} />
            </div>
          )}
          
          {upload.imageUrl && (
            <img
              src={upload.imageUrl}
              alt="Uploaded"
              className="w-full h-auto max-h-96 object-cover"
            />
          )}
          
          {upload.pdfUrl && (
            <a
              href={upload.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 py-8 bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 transition-all duration-300"
            >
              <i className="fas fa-file-pdf text-3xl"></i>
              <span className="font-semibold">Ouvrir le PDF</span>
            </a>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
          <button
            onClick={() => handleLike(upload)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-110 ${
              likedUploads[upload.id] 
                ? 'bg-red-50 text-red-500' 
                : 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-500'
            }`}
            disabled={likedUploads[upload.id]}
          >
            <i className={`fas fa-heart text-lg ${likedUploads[upload.id] ? 'animate-pulse' : ''}`}></i>
            <span className="font-semibold">{upload.likes || 0}</span>
          </button>
          
          {renderSocialButtons(upload)}
        </div>

        <button
          onClick={() => toggleDetails(upload.id)}
          className="w-full py-2 text-blue-600 hover:text-blue-700 font-medium hover:bg-blue-50 rounded-lg transition-all duration-300"
        >
          {expandedItems[upload.id] ? '▲ Cacher Détails' : '▼ Voir Détails'}
        </button>
        
        {expandedItems[upload.id] && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-700 whitespace-pre-wrap">{upload.textContent}</p>
            <div className="mt-4">
              <Map locations={userLocations} highlightedUserId={upload.userId} />
            </div>
          </div>
        )}
        
        <div className="mt-4">
          <Chat uploadId={upload.id} user={user} />
        </div>
      </div>
    ));
  };

  const navigateToChat = (uploadId, messageId) => {
    console.log(`Navigating to chat for upload: ${uploadId}, message: ${messageId}`);
  };

  return (
    <div className={`min-h-screen ${colors.bg} ${colors.text} transition-all duration-300 pb-24 md:pl-24`}>
      {/* Header Section */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg shadow-md">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <Cadran />
            <div className="flex space-x-2">
              <FaStar className="text-yellow-500 text-2xl animate-pulse" style={{ animationDelay: '0s' }} />
              <FaStar className="text-yellow-500 text-2xl animate-pulse" style={{ animationDelay: '0.2s' }} />
              <FaStar className="text-yellow-500 text-2xl animate-pulse" style={{ animationDelay: '0.4s' }} />
            </div>
            <Notification user={user} navigateToChat={navigateToChat} />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Search Bar */}
        <div className="relative mb-6">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="🔍 Rechercher des uploads..."
            className="w-full px-6 py-4 rounded-2xl border-2 border-gray-200 focus:border-red-500 focus:ring-4 focus:ring-red-100 transition-all duration-300 text-lg shadow-lg"
          />
        </div>

        {/* Banner Section */}
        <div className="mb-8 bg-gradient-to-br from-red-500 via-red-600 to-red-700 rounded-3xl shadow-2xl overflow-hidden transform hover:scale-[1.02] transition-all duration-500">
          {uploads.length > 0 && (
            <div 
              onClick={() => handleBannerClick(uploads[bannerIndex])} 
              className="cursor-pointer p-8 md:p-12 text-white relative"
            >
              <div className="absolute inset-0 bg-black/20"></div>
              <div className="relative z-10">
                <h2 className="text-3xl md:text-5xl font-bold mb-4 drop-shadow-lg">{uploads[bannerIndex]?.title}</h2>
                <p className="text-lg md:text-xl opacity-90 drop-shadow-md">{uploads[bannerIndex]?.description}</p>
              </div>
              <div className="absolute bottom-4 right-4 flex gap-2">
                {uploads.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      idx === bannerIndex ? 'bg-white w-8' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Content Display */}
        {showContent && currentUpload && (
          <div className="mb-8 bg-white rounded-2xl shadow-xl overflow-hidden">
            {currentUpload.videoUrl && (
              <div className="aspect-video">
                <VideoComponent videoUrl={videoUrl} />
              </div>
            )}
            <div className="p-6">
              <Chat uploadId={currentUpload.id} user={user} />
            </div>
          </div>
        )}

        {/* Vertical List Section */}
        <div className="bg-white rounded-3xl shadow-xl mb-8 overflow-hidden">
          <div className="bg-gradient-to-r from-red-500 to-red-600 p-6">
            <div className="flex items-center gap-3 text-white">
              <FaList className="text-2xl" />
              <h2 className="text-2xl font-bold">Fil d'Actualité</h2>
            </div>
          </div>
          <div className="p-6 max-h-[800px] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {renderVerticalList()}
            </div>
          </div>
        </div>

        {/* Stories Section */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-red-500 to-red-600 p-6">
            <div className="flex items-center gap-3 text-white">
              <FaArrowsAltH className="text-2xl" />
              <h2 className="text-2xl font-bold">Stories Vidéo</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="flex overflow-x-auto gap-6 pb-4 custom-scrollbar">
              {filteredUploads.filter(upload => upload.videoUrl).map(upload => (
                <div 
                  key={upload.id} 
                  className="flex-shrink-0 w-72 bg-gray-50 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                >
                  <div className="relative aspect-video bg-black">
                    <VideoComponent videoUrl={upload.videoUrl} />
                  </div>
                  <div className="p-4">
                    <h2 className="font-bold text-lg mb-3 truncate">{upload.title}</h2>
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => handleLike(upload)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-110 ${
                          likedUploads[upload.id] 
                            ? 'bg-red-50 text-red-500' 
                            : 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-500'
                        }`}
                      >
                        <i className={`fas fa-heart ${likedUploads[upload.id] ? 'animate-pulse' : ''}`}></i>
                        <span className="font-semibold">{upload.likes || 0}</span>
                      </button>
                    </div>
                    {renderSocialButtons(upload)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full mx-4 transform scale-100 animate-scale-in">
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-t-3xl">
              <div className="flex items-center justify-between text-white">
                <h2 className="text-2xl font-bold">Partager</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-all duration-300"
                >
                  <FaTimes className="text-xl" />
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => shareLink('facebook')} 
                  className="flex flex-col items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-2xl transition-all duration-300 transform hover:scale-105"
                >
                  <i className="fab fa-facebook text-4xl text-blue-600"></i>
                  <span className="font-medium text-blue-600">Facebook</span>
                </button>
                <button 
                  onClick={() => shareLink('twitter')} 
                  className="flex flex-col items-center gap-3 p-4 bg-sky-50 hover:bg-sky-100 rounded-2xl transition-all duration-300 transform hover:scale-105"
                >
                  <i className="fab fa-twitter text-4xl text-sky-500"></i>
                  <span className="font-medium text-sky-500">Twitter</span>
                </button>
                <button 
                  onClick={() => shareLink('instagram')} 
                  className="flex flex-col items-center gap-3 p-4 bg-pink-50 hover:bg-pink-100 rounded-2xl transition-all duration-300 transform hover:scale-105"
                >
                  <i className="fab fa-instagram text-4xl text-pink-600"></i>
                  <span className="font-medium text-pink-600">Instagram</span>
                </button>
                <button 
                  onClick={() => shareLink('whatsapp')} 
                  className="flex flex-col items-center gap-3 p-4 bg-green-50 hover:bg-green-100 rounded-2xl transition-all duration-300 transform hover:scale-105"
                >
                  <i className="fab fa-whatsapp text-4xl text-green-600"></i>
                  <span className="font-medium text-green-600">WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scale-in {
          from { 
            transform: scale(0.9);
            opacity: 0;
          }
          to { 
            transform: scale(1);
            opacity: 1;
          }
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }

        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #ef4444, #dc2626);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #dc2626, #b91c1c);
        }

        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default Home;