
import React from "react";
import "./index.css";

function App() {
  return (
    <>
      {/* LOGIN / CREATE ACCOUNT */}
      <section id="authScreen" className="auth-screen">
        <div className="auth-brand">
          <div className="brand-mark">P</div>
          <span>PASS THE PARCEL</span>
        </div>

        <div className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">THE STUDENT EXCHANGE</p>
            <h1>
              Good things find
              <br />
              new homes.
            </h1>
            <p>
              Buy, sell, swap and share with your campus community.
            </p>
          </div>

          <div className="auth-tabs">
            <button type="button" className="auth-tab active" data-auth-tab="login">
              Log in
            </button>
            <button type="button" className="auth-tab" data-auth-tab="signup">
              Create account
            </button>
          </div>

          <form id="loginForm" className="auth-form">
            <label htmlFor="loginCollege">College / University</label>
            <select id="loginCollege" required>
              <option value="KIET Group of Institutions">KIET Group of Institutions</option>
              <option value="KIIT University">KIIT University</option>
              <option value="IIT Delhi">IIT Delhi</option>
              <option value="IIT Bombay">IIT Bombay</option>
              <option value="IIT Kanpur">IIT Kanpur</option>
              <option value="IIT Roorkee">IIT Roorkee</option>
              <option value="IIT Madras">IIT Madras</option>
              <option value="IIT Kharagpur">IIT Kharagpur</option>
              <option value="JSS Academy">JSS Academy</option>
              <option value="Other">Other college</option>
            </select>

            <label htmlFor="loginEmail">College email</label>
            <input
              id="loginEmail"
              type="email"
              autoComplete="email"
              placeholder="you@kiet.edu"
              required
            />

            <label htmlFor="loginPassword">Password</label>
            <input
              id="loginPassword"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />

            <button type="submit" className="primary-btn">Log in</button>

            <button type="button" id="forgotPasswordBtn" className="text-btn">
              Forgot password?
            </button>
          </form>

          <form id="signupForm" className="auth-form hidden">
            <label htmlFor="signupName">Your name</label>
            <input
              id="signupName"
              type="text"
              autoComplete="name"
              placeholder="Full name"
              required
            />

            <label htmlFor="signupCollege">College / University</label>
            <select id="signupCollege" required>
              <option value="KIET Group of Institutions">KIET Group of Institutions</option>
              <option value="KIIT University">KIIT University</option>
              <option value="IIT Delhi">IIT Delhi</option>
              <option value="IIT Bombay">IIT Bombay</option>
              <option value="IIT Kanpur">IIT Kanpur</option>
              <option value="IIT Roorkee">IIT Roorkee</option>
              <option value="IIT Madras">IIT Madras</option>
              <option value="IIT Kharagpur">IIT Kharagpur</option>
              <option value="JSS Academy">JSS Academy</option>
              <option value="Other">Other college</option>
            </select>

            <label htmlFor="signupEmail">College email</label>
            <input
              id="signupEmail"
              type="email"
              autoComplete="email"
              placeholder="you@kiet.edu"
              required
            />

            <label htmlFor="signupPassword">Password</label>
            <input
              id="signupPassword"
              type="password"
              autoComplete="new-password"
              minLength={6}
              placeholder="At least 6 characters"
              required
            />

            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={6}
              placeholder="Enter your password again"
              required
            />

            <button type="submit" className="primary-btn">
              Create my account
            </button>
          </form>

          <p className="auth-footnote">
            A little less waste. A little more community.
          </p>
        </div>
      </section>

      {/* APPLICATION */}
      <div id="appScreen" className="app hidden">
        <header className="topbar">
          <button
            id="homeLogo"
            className="brand logo-button"
            aria-label="Go to Explore"
          >
            <span className="brand-mark">P</span>
            <span>PASS THE PARCEL</span>
          </button>

          <div className="topbar-actions">
            <button
              type="button"
              id="themeToggle"
              className="icon-btn"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              ☾
            </button>

            <button
              type="button"
              id="notificationBtn"
              className="icon-btn notification-icon-btn"
              title="Notifications"
              aria-label="Notifications"
            >
              🔔 <span id="notificationDot"></span>
            </button>

            <button
              type="button"
              id="headerProfile"
              className="profile-avatar"
              aria-label="Open profile"
            >
              V
            </button>
          </div>
        </header>

        <main className="main-content">
          {/* EXPLORE */}
          <section id="explorePage" className="page active">
            <div className="welcome-row">
              <div>
                <p className="eyebrow">YOUR CAMPUS MARKETPLACE</p>
                <h1>
                  Find it. <span>Love it.</span>
                  <br />
                  Pass it on.
                </h1>
                <p className="muted">
                  Discover something useful from someone on campus.
                </p>
              </div>
              <div className="welcome-decoration">✳</div>
            </div>

            <div className="search-row">
              <div className="search-box">
                <span>⌕</span>
                <input
                  id="searchInput"
                  type="search"
                  placeholder="Search books, notes, gadgets..."
                  aria-label="Search listings"
                />
              </div>

              <div className="filter-wrap">
                <button
                  type="button"
                  id="filterToggle"
                  className="filter-button"
                  aria-label="Toggle filters"
                >
                  ☷ Filters <span>⌄</span>
                </button>

                <div id="filterDropdown" className="filter-dropdown hidden">
                  <label htmlFor="sortSelect">Sort by</label>
                  <select id="sortSelect">
                    <option value="newest">Newest first</option>
                    <option value="low">Price: Low to high</option>
                    <option value="high">Price: High to low</option>
                    <option value="az">Name: A–Z</option>
                  </select>

                  <label htmlFor="typeFilter">Listing type</label>
                  <select id="typeFilter">
                    <option value="All">All types</option>
                    <option value="For sale">For sale</option>
                    <option value="Free">Free</option>
                    <option value="Swap">Swap</option>
                  </select>

                  <label htmlFor="conditionFilter">Condition</label>
                  <select id="conditionFilter">
                    <option value="All">Any condition</option>
                    <option value="Like new">Like new</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                  </select>

                  <button type="button" id="clearFilters" className="clear-filter-btn">
                    Clear filters
                  </button>
                </div>
              </div>
            </div>

            <div className="category-row" id="categoryFilters">
              <button type="button" className="category-chip active" data-category="All">All</button>
              <button type="button" className="category-chip" data-category="Books">Books</button>
              <button type="button" className="category-chip" data-category="Notes">Notes</button>
              <button type="button" className="category-chip" data-category="Electronics">Electronics</button>
              <button type="button" className="category-chip" data-category="Sports">Sports</button>
              <button type="button" className="category-chip" data-category="Lifestyle">Lifestyle</button>
              <button type="button" className="category-chip" data-category="Other">Other</button>
            </div>

            <div className="hero-banner">
              <div>
                <p className="eyebrow">A SECOND LIFE STARTS HERE</p>
                <h2>
                  Good things
                  <br />
                  deserve a second life.
                </h2>
                <p>Give your pre-loved things a new story.</p>
                <button type="button" className="light-btn" data-go="list">
                  List an item ↗
                </button>
              </div>
              <div className="hero-art">✿</div>
            </div>

            <div className="section-heading">
              <div>
                <p className="eyebrow">THE LATEST FINDS</p>
                <h2>Fresh on campus</h2>
              </div>
              <span id="listingCount" className="muted"></span>
            </div>

            <div id="listingGrid" className="listing-grid"></div>

            <div id="emptyListings" className="empty-state hidden">
              <span>✿</span>
              <h3>No items found</h3>
              <p>Try another search or filter.</p>
            </div>
          </section>

          {/* SAVED */}
          <section id="savedPage" className="page">
            <div className="page-heading">
              <p className="eyebrow">YOUR LITTLE COLLECTION</p>
              <h1>Saved <span>for later.</span></h1>
              <p className="muted">All the things you've had your eye on.</p>
            </div>

            <div id="savedGrid" className="listing-grid"></div>

            <div id="emptySaved" className="empty-state">
              <span>♡</span>
              <h3>Nothing saved just yet</h3>
              <p>Tap the heart on an item to keep it here.</p>
            </div>
          </section>

          {/* LIST AN ITEM */}
          <section id="listPage" className="page">
            <div className="page-heading">
              <p className="eyebrow">GIVE YOUR THINGS A NEW HOME</p>
              <h1>List an <span>item.</span></h1>
              <p className="muted">
                Someone on campus might be looking for exactly this.
              </p>
            </div>

            <form id="listingForm" className="listing-form">
              <input
                type="hidden"
                id="editListingId"
                name="editListingId"
                value=""
              />

              <div className="photo-upload" id="photoUpload">
                <div className="photo-placeholder">
                  <span>＋</span>
                  <strong>Add a photo</strong>
                  <small>Choose from your library or camera</small>
                </div>

                <img id="photoPreview" className="hidden" alt="Item preview" />

                <button
                  type="button"
                  id="photoRemoveBtn"
                  className="secondary-btn hidden"
                  aria-label="Remove selected photo"
                >
                  Remove photo ×
                </button>
              </div>

              <input id="itemPhoto" type="file" accept="image/jpeg,image/png,image/webp" hidden />

              <div className="form-grid">
                <div className="form-field full">
                  <label htmlFor="itemName">Item name</label>
                  <input
                    id="itemName"
                    type="text"
                    placeholder="e.g. Engineering Mathematics"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="itemCategory">Category</label>
                  <select id="itemCategory" required>
                    <option value="Books">Books</option>
                    <option value="Notes">Notes</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Sports">Sports</option>
                    <option value="Lifestyle">Lifestyle</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="itemPrice">Price (₹)</label>
                  <input
                    id="itemPrice"
                    type="number"
                    min="0"
                    placeholder="250"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="itemCondition">Condition</label>
                  <select id="itemCondition">
                    <option>Like new</option>
                    <option>Good</option>
                    <option>Fair</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="itemType">Listing type</label>
                  <select id="itemType">
                    <option>For sale</option>
                    <option>Free</option>
                    <option>Swap</option>
                  </select>
                </div>

                <div className="form-field full">
                  <label htmlFor="itemDescription">Description</label>
                  <textarea
                    id="itemDescription"
                    rows={4}
                    placeholder="Tell others a little about your item..."
                  />
                </div>
              </div>

              <div className="listing-form-actions">
                <button type="submit" id="listingSubmitBtn" className="primary-btn">
                  Publish listing ↗
                </button>

                <button
                  type="button"
                  id="cancelEditBtn"
                  className="secondary-btn hidden"
                >
                  Cancel editing
                </button>
              </div>
            </form>
          </section>

          {/* MESSAGES */}
          <section id="messagesPage" className="page">
            <div className="page-heading">
              <p className="eyebrow">CAMPUS CONVERSATIONS</p>
              <h1>Your <span>messages.</span></h1>
              <p className="muted">Your conversations with other students.</p>
            </div>

            <div id="conversationList" className="conversation-list"></div>

            <div id="emptyConversations" className="empty-state hidden">
              <span>♡</span>
              <h3>No conversations yet</h3>
              <p>Open a listing and message its seller to start a conversation.</p>
            </div>
          </section>

          {/* FULL CHAT VIEW */}
          <section id="chatPage" className="page">
            <div className="chat-page">
              <div className="chat-page-header">
                <button type="button" id="backToConversations" className="back-btn" aria-label="Back to conversations">
                  ←
                </button>
                <div className="chat-avatar" id="activeChatAvatar">A</div>
                <div className="chat-person">
                  <strong id="activeChatName">Student</strong>
                  <small id="activeChatProduct">Item conversation</small>
                </div>
              </div>

              <div id="chatMessages" className="chat-messages chat-page-messages"></div>

              <div
                id="chatAttachmentPreview"
                className="chat-attachment-preview hidden"
                aria-live="polite"
              ></div>

              <form id="chatCompose" className="chat-compose">
                <div className="chat-attach-actions">
                  <button
                    type="button"
                    id="attachFileBtn"
                    className="attach-btn"
                    title="Attach photos or files"
                    aria-label="Attach photos or files"
                  >
                    ＋
                  </button>

                  <input
                    id="chatFileInput"
                    type="file"
                    accept="image/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.zip"
                    multiple
                    hidden
                  />
                </div>

                <input
                  id="chatMessageInput"
                  placeholder="Write a message..."
                  autoComplete="off"
                  aria-label="Write a message"
                />

                <button type="submit">Send</button>
              </form>
            </div>
          </section>

          {/* PROFILE */}
          <section id="profilePage" className="page">
            <div className="page-heading">
              <p className="eyebrow">YOUR LITTLE CORNER</p>
              <h1>Your <span>profile.</span></h1>
            </div>

            <div className="profile-card">
              <div id="profileAvatar" className="large-avatar">V</div>
              <h2 id="profileName">Student Name</h2>
              <p id="profileEmail" className="muted"></p>
              <p id="profileCollege" className="college-tag"></p>

              <div className="profile-stats">
                <div>
                  <strong id="myListingCount">0</strong>
                  <span>Listings</span>
                </div>
                <div>
                  <strong id="mySavedCount">0</strong>
                  <span>Saved</span>
                </div>
                <div>
                  <strong id="myOrderCount">0</strong>
                  <span>Orders</span>
                </div>
              </div>
            </div>

            <div className="profile-menu">
              <button type="button" className="profile-menu-item" data-profile-view="orders">
                <span className="menu-icon">▣</span>
                <span>
                  <strong>My orders</strong>
                  <small>Orders you've placed</small>
                </span>
                <b>›</b>
              </button>

              <button type="button" className="profile-menu-item" data-profile-view="listings">
                <span className="menu-icon">♧</span>
                <span>
                  <strong>My listings</strong>
                  <small>Manage the items you've listed</small>
                </span>
                <b>›</b>
              </button>

              <button type="button" className="profile-menu-item" data-profile-view="about">
                <span className="menu-icon">✿</span>
                <span>
                  <strong>About Pass the Parcel</strong>
                  <small>Our idea and purpose</small>
                </span>
                <b>›</b>
              </button>

              <button type="button" className="profile-menu-item" data-profile-view="help">
                <span className="menu-icon">?</span>
                <span>
                  <strong>Help & support</strong>
                  <small>Frequently asked questions</small>
                </span>
                <b>›</b>
              </button>

              <button type="button" id="logoutBtn" className="profile-menu-item logout-item">
                <span className="menu-icon">↗</span>
                <span>
                  <strong>Log out</strong>
                  <small>Sign out of your account</small>
                </span>
                <b>›</b>
              </button>
            </div>
          </section>

          {/* PROFILE SUBPAGES */}
          <section id="profileSubPage" className="page">
            <div className="subpage-heading">
              <button type="button" id="backToProfile" className="back-btn">
                ← Back to profile
              </button>
              <p className="eyebrow">YOUR ACCOUNT</p>
              <h1 id="profileSubTitle">My orders</h1>
            </div>
            <div id="profileSubContent"></div>
          </section>
        </main>

        {/* BOTTOM NAV */}
        <nav className="bottom-nav" aria-label="Main navigation">
          <button type="button" className="nav-btn active" data-page="explore">
            <span>⌂</span>
            <small>Explore</small>
          </button>

          <button type="button" className="nav-btn" data-page="saved">
            <span>♡</span>
            <small>Saved</small>
          </button>

          <button type="button" className="nav-btn list-nav" data-page="list">
            <span>＋</span>
            <small>List item</small>
          </button>

          <button type="button" className="nav-btn" data-page="messages">
            <span>▤</span>
            <small>Messages</small>
          </button>

          <button type="button" className="nav-btn" data-page="profile">
            <span>○</span>
            <small>Profile</small>
          </button>
        </nav>
      </div>

      {/* PRODUCT DETAIL MODAL */}
      <div id="itemModal" className="modal hidden">
        <div className="detail-card">
          <button type="button" className="modal-close" data-close="itemModal" aria-label="Close item details">
            ×
          </button>

          <div className="detail-image-wrap">
            <img id="modalImage" alt="Item image" />
            <div id="modalEmoji" className="detail-emoji">✿</div>
          </div>

          <div className="detail-content">
            <p id="modalCategory" className="eyebrow"></p>
            <h1 id="modalName"></h1>

            <div className="detail-price-row">
              <h2 id="modalPrice"></h2>
              <span id="modalType" className="detail-tag"></span>
            </div>

            <div className="detail-info-grid">
              <div>
                <small>Condition</small>
                <strong id="modalCondition"></strong>
              </div>
              <div>
                <small>Seller</small>
                <strong id="modalSeller"></strong>
              </div>
            </div>

            <div className="detail-description">
              <h3>About this item</h3>
              <p id="modalDescription"></p>
            </div>

            <div id="sellerActions">
              <button type="button" id="contactSellerBtn" className="primary-btn">
                Message seller
              </button>
              <button type="button" id="orderItemBtn" className="secondary-btn">
                Place order
              </button>
            </div>

            <div id="ownerActions" className="hidden">
              <div className="owner-note">This is your listing.</div>
              <button type="button" id="viewInterestedBtn" className="primary-btn">
                View interested people
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PASSWORD RECOVERY MODAL */}
      <div id="otpModal" className="modal hidden">
        <div className="modal-card otp-card">
          <button
            type="button"
            className="modal-close"
            data-close="otpModal"
            aria-label="Close password recovery"
          >
            ×
          </button>

          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h2>Reset your password.</h2>

          <form id="otpRequestForm">
            <label htmlFor="resetEmail">College email address</label>
            <input
              id="resetEmail"
              type="email"
              autoComplete="email"
              required
              placeholder="Your registered college email"
            />

            <button className="primary-btn" type="submit">
              Send password reset link
            </button>
          </form>

          <div id="otpVerifyArea" className="hidden">
            <p className="muted">
              Enter your new password below.
            </p>

            <label htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              minLength={6}
              autoComplete="new-password"
              placeholder="Enter your new password"
            />

            <label htmlFor="confirmNewPassword">Confirm new password</label>
            <input
              id="confirmNewPassword"
              type="password"
              minLength={6}
              autoComplete="new-password"
              placeholder="Enter your new password again"
            />

            <button
              type="button"
              id="resetPasswordBtn"
              className="primary-btn"
            >
              Update password
            </button>
          </div>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      <div id="notificationPanel" className="notification-panel hidden">
        <div className="panel-heading">
          <h3>Notifications</h3>
          <button type="button" id="closeNotifications" aria-label="Close notifications">
            ×
          </button>
        </div>
        <div id="notificationList"></div>
      </div>

      {/* IN-APP CHATBOT */}
      <button
        type="button"
        id="chatbotToggle"
        className="chatbot-toggle"
        aria-label="Open Parcel Assistant"
      >
        ✦
      </button>

      <div id="chatbotPanel" className="chatbot-panel hidden">
        <div className="chatbot-header">
          <div>
            <strong>Parcel Assistant</strong>
            <small>Your campus helper</small>
          </div>
          <button type="button" id="closeChatbot" aria-label="Close assistant">
            ×
          </button>
        </div>

        <div id="botMessages" className="bot-messages">
          <div className="bot-message">
            Hey there! ✿ Need help finding something or listing an item?
          </div>
        </div>

        <form id="botForm" className="bot-input-row">
          <input
            id="botInput"
            placeholder="Ask me anything..."
            required
            autoComplete="off"
            aria-label="Ask Parcel Assistant"
          />
          <button type="submit" aria-label="Send message">➤</button>
        </form>
      </div>

      <div id="toast" className="toast" role="status" aria-live="polite"></div>
    </>
  );
}

export default App;
