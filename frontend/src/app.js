import { supabase } from "./supabaseClient.js";

const COLLEGE_DOMAINS = {
    "KIET Group of Institutions": "kiet.edu",
    "KIIT University": "kiit.ac.in",
    "IIT Delhi": "iitd.ac.in",
    "IIT Bombay": "iitb.ac.in",
    "IIT Kanpur": "iitk.ac.in",
    "IIT Roorkee": "iitr.ac.in",
    "IIT Madras": "iitm.ac.in",
    "IIT Kharagpur": "iitkgp.ac.in",
    "JSS Academy": "jssateb.ac.in",
    Other: ""
};

const STORAGE_KEY = "passTheParcelData";
const IMAGE_BUCKET = "listing-images";

export function initializeApp() {
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => [...document.querySelectorAll(selector)];

    if (window.__parcelAppInitialized) return () => {};
    window.__parcelAppInitialized = true;

    const emptyData = () => ({
        users: [],
        listings: [],
        saved: [],
        chats: [],
        orders: [],
        notifications: []
    });

    const loadData = () => {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (!stored || typeof stored !== "object") return emptyData();

            return {
                ...emptyData(),
                ...stored,
                users: [],
                listings: [],
                chats: [],
                orders: [],
                saved: Array.isArray(stored.saved) ? stored.saved : [],
                notifications: Array.isArray(stored.notifications) ?
                    stored.notifications :
                    []
            };
        } catch {
            return emptyData();
        }
    };

    let data = loadData();
    let currentUser = null;
    let activeCategory = "All";
    let activePage = "explore";
    let selectedListing = null;
    let activeChatId = null;
    let activeChatListing = null;
    let activeMessages = [];
    let selectedImageFile = null;
    let toastTimer;
    let authSubscription = null;
    let messageSubscription = null;

    const sellerProfiles = new Map();

    // Listings that are only needed to show context inside chats
    // (e.g. a listing shared in a conversation). Kept separate from
    // data.listings so they never leak back into Explore / My listings
    // after being deleted or if they belong to another college.
    const conversationListings = new Map();

    const saveData = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            ...data,
            listings: [],
            chats: [],
            orders: []
        }));
    };

    const escapeHTML = (value = "") =>
        String(value).replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    const createId = () =>
        `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const showToast = (message) => {
        const toast = $("#toast");
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
    };

    const money = (price) =>
        Number(price) === 0 ?
        "Free" :
        `₹${Number(price).toLocaleString("en-IN")}`;

    const getUserListings = () =>
        data.listings.filter((item) => item.sellerId === currentUser?.id);

    const getUserSaved = () =>
        data.saved.filter((id) =>
            data.listings.some((item) => item.id === id)
        );

    const getUserOrders = () =>
        data.orders.filter((order) => order.buyer_id === currentUser?.id);

    const addNotification = (email, message) => {
        if (!email) return;

        data.notifications.push({
            id: createId(),
            email,
            message,
            date: new Date().toISOString(),
            read: false
        });

        saveData();
    };

    const openModal = (id) =>
        document.getElementById(id)?.classList.remove("hidden");

    const closeModal = (id) =>
        document.getElementById(id)?.classList.add("hidden");

    $$("[data-close]").forEach((button) => {
        button.addEventListener("click", () => closeModal(button.dataset.close));
    });

    $$(".modal").forEach((modal) => {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) modal.classList.add("hidden");
        });
    });

    // ---------- AUTHENTICATION ----------

    const showAuthTab = (tab) => {
        $$(".auth-tab").forEach((button) => {
            button.classList.toggle("active", button.dataset.authTab === tab);
        });

        $("#loginForm")?.classList.toggle("hidden", tab !== "login");
        $("#signupForm")?.classList.toggle("hidden", tab !== "signup");
    };

    const showAuthScreen = () => {
        currentUser = null;
        $("#appScreen")?.classList.add("hidden");
        $("#authScreen")?.classList.remove("hidden");
        $("#loginForm")?.reset();
        showAuthTab("login");
    };

    $$("[data-auth-tab]").forEach((button) => {
        button.addEventListener("click", () => showAuthTab(button.dataset.authTab));
    });

    const updateEmailPlaceholder = (collegeSelector, emailSelector) => {
        const college = $(collegeSelector);
        const email = $(emailSelector);
        if (!college || !email) return;

        const update = () => {
            const domain = COLLEGE_DOMAINS[college.value];
            email.placeholder = domain ? `you@${domain}` : "your college email";
        };

        college.addEventListener("change", update);
        update();
    };

    updateEmailPlaceholder("#loginCollege", "#loginEmail");
    updateEmailPlaceholder("#signupCollege", "#signupEmail");

    const validateCollegeEmail = (email, college) => {
        const domain = COLLEGE_DOMAINS[college];

        if (!email.includes("@") || !email.split("@")[1]) {
            return "Enter a valid email address.";
        }

        if (domain && email.toLowerCase().split("@")[1] !== domain) {
            return `Please use your ${domain} college email address.`;
        }

        return "";
    };

    const profileFromRow = (profile) => ({
        id: profile.id,
        name: profile.full_name?.trim() || "",
        email: profile.email || "",
        college: profile.college_name || "",
        collegeDomain: profile.college_domain || "",
        avatarUrl: profile.avatar_url || ""
    });

    const getProfile = async(authUser) => {
        const { data: profile, error } = await supabase
            .from("profiles")
            .select("id, full_name, email, college_name, college_domain, avatar_url")
            .eq("id", authUser.id)
            .maybeSingle();

        if (error) {
            console.error("Profile retrieval error:", error);
            throw new Error("Could not load your profile. Please try again.");
        }

        if (!profile) {
            throw new Error("Your account exists, but its profile could not be found.");
        }

        const result = profileFromRow(profile);
        result.email ||= authUser.email || "";
        sellerProfiles.set(result.id, result);

        return result;
    };

    const fetchProfiles = async(ids) => {
        const uniqueIds = [...new Set((ids || []).filter(Boolean))]
            .filter((id) => !sellerProfiles.has(id));

        if (!uniqueIds.length) return;

        const { data: profiles, error } = await supabase
            .from("profiles")
            .select("id, full_name, email, college_name, college_domain, avatar_url")
            .in("id", uniqueIds);

        if (error) {
            console.error("Seller profile retrieval error:", error);
            return;
        }

        (profiles || []).forEach((profile) => {
            sellerProfiles.set(profile.id, profileFromRow(profile));
        });
    };

    // ---------- LISTINGS ----------

    const normalizeListingType = (value) => {
        const normalized = String(value || "").trim().toLowerCase();

        if (["for sale", "sale"].includes(normalized)) return "sale";
        if (normalized === "free") return "free";
        if (["swap", "exchange"].includes(normalized)) return "exchange";

        throw new Error("Please select a valid listing type.");
    };

    const displayListingType = (value) => {
        if (value === "sale") return "For sale";
        if (value === "free") return "Free";
        if (value === "exchange") return "Swap";
        return value || "";
    };

    const mapSupabaseListing = (row, signedPhoto = "") => {
        const seller = sellerProfiles.get(row.seller_id);
        const isOwner = row.seller_id === currentUser?.id;

        return {
            id: row.id,
            sellerId: row.seller_id,
            name: row.title,
            description: row.description || "",
            category: row.category,
            price: Number(row.price),
            condition: row.condition || "",
            type: row.listing_type,
            photo: signedPhoto,
            imagePath: row.image_url || "",
            ownerName: seller?.name || (isOwner ? currentUser.name : ""),
            ownerEmail: seller?.email || (isOwner ? currentUser.email : ""),
            college: seller?.college || (isOwner ? currentUser.college : ""),
            createdAt: new Date(row.created_at).getTime()
        };
    };

    const createSignedImageUrl = async(imagePath) => {
        if (!imagePath) return "";

        const { data: imageData, error } = await supabase.storage
            .from(IMAGE_BUCKET)
            .createSignedUrl(imagePath, 3600);

        if (error) {
            console.error("Image URL error:", error);
            return "";
        }

        return imageData?.signedUrl || "";
    };

    const fetchListings = async() => {
        if (!currentUser) return;

        const { data: rows, error } = await supabase
            .from("listings")
            .select(`
        id, seller_id, title, description, category, price,
        condition, listing_type, image_url, college_domain,
        status, created_at
      `)
            .eq("college_domain", currentUser.collegeDomain)
            .eq("status", "active")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Fetch listings error:", error);
            showToast("Could not load listings. Please refresh.");
            return;
        }

        await fetchProfiles((rows || []).map((row) => row.seller_id));

        data.listings = await Promise.all(
            (rows || []).map(async(row) => {
                const photo = await createSignedImageUrl(row.image_url);
                return mapSupabaseListing(row, photo);
            })
        );

        renderListings();
        renderSaved();
        updateProfile();
    };

    const moderateImage = async(file) => {
        const imageBase64 = await new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
                const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
                const c = document.createElement("canvas");
                c.width = Math.round(img.width * scale);
                c.height = Math.round(img.height * scale);
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url);
                resolve(c.toDataURL("image/jpeg", 0.8).split(",")[1]);
            };
            img.onerror = () => reject(new Error("Could not read that image."));
            img.src = url;
        });

        const res = await fetch("/api/moderate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageBase64 })
        });
        if (!res.ok) throw new Error("Could not check your image. Please try again.");
        const result = await res.json();
        if (!result.approved) throw new Error(result.reason);
    };

    const uploadListingImage = async(file) => {
        if (!file) return "";

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            throw new Error("Please use a JPG, PNG or WebP image.");
        }

        if (file.size > 10 * 1024 * 1024) {
            throw new Error("Image must be smaller than 10 MB.");
        }

        await moderateImage(file);

        const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
        const imagePath = `${currentUser.id}/${crypto.randomUUID()}-${safeName}`;

        const { error } = await supabase.storage
            .from(IMAGE_BUCKET)
            .upload(imagePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (error) {
            console.error("Image upload error:", error);
            throw new Error(error.message || "Could not upload your image.");
        }

        return imagePath;
    };

    const createSupabaseListing = async(listing, file) => {
        let imagePath = "";

        try {
            if (file) imagePath = await uploadListingImage(file);

            const { data: row, error } = await supabase
                .from("listings")
                .insert({
                    seller_id: currentUser.id,
                    title: listing.name,
                    description: listing.description,
                    category: listing.category,
                    price: listing.price,
                    condition: listing.condition,
                    listing_type: normalizeListingType(listing.type),
                    image_url: imagePath || null,
                    college_domain: currentUser.collegeDomain,
                    status: "active"
                })
                .select()
                .single();

            if (error) throw error;

            sellerProfiles.set(currentUser.id, currentUser);

            const photo = await createSignedImageUrl(row.image_url);
            const newListing = mapSupabaseListing(row, photo);

            data.listings.unshift(newListing);
            return newListing;
        } catch (error) {
            if (imagePath) {
                await supabase.storage.from(IMAGE_BUCKET).remove([imagePath]);
            }
            throw error;
        }
    };



    const deleteSupabaseListing = async(listing) => {
        if (!currentUser || !listing || listing.sellerId !== currentUser.id) {
            throw new Error("You can only delete your own listings.");
        }

        const { data: updatedListing, error } = await supabase
            .from("listings")
            .update({ status: "removed" })
            .eq("id", listing.id)
            .eq("seller_id", currentUser.id)
            .select("id")
            .maybeSingle();

        if (error) {
            console.error("Supabase listing deletion error:", error);
            throw new Error(error.message || "Could not delete this listing.");
        }

        if (!updatedListing) {
            throw new Error("Listing was not deleted. Check your Supabase permissions.");
        }

        data.listings = data.listings.filter(
            (item) => item.id !== listing.id
        );

        conversationListings.delete(listing.id);

        data.saved = data.saved.filter(
            (id) => id !== listing.id
        );

        saveData();

        renderListings();
        renderSaved();
        renderMyListings();
        updateProfile();
    };


    // ---------- ORDERS ----------

    const fetchOrders = async() => {
        if (!currentUser) return;

        const { data: rows, error } = await supabase
            .from("orders")
            .select(`
        id, listing_id, buyer_id, seller_id,
        status, created_at, updated_at
      `)
            .or(`buyer_id.eq.${currentUser.id},seller_id.eq.${currentUser.id}`)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Fetch orders error:", error);
            showToast(error.message || "Could not load your orders.");
            return;
        }

        data.orders = rows || [];
        updateProfile();

        if (activePage === "profileSub") {
            const title = $("#profileSubTitle")?.textContent;
            if (title === "My orders") renderOrders();
        }
    };

    const createOrder = async(listing) => {
        if (!currentUser || !listing) return;

        if (listing.sellerId === currentUser.id) {
            showToast("You cannot order your own listing.");
            return;
        }

        const button = $("#orderItemBtn");
        if (button) button.disabled = true;

        try {
            const { data: existingOrders, error: checkError } = await supabase
                .from("orders")
                .select("id, status")
                .eq("listing_id", listing.id)
                .eq("buyer_id", currentUser.id);

            if (checkError) throw checkError;

            const activeOrder = (existingOrders || []).find((order) =>
                !["cancelled", "rejected", "completed"].includes(
                    String(order.status).toLowerCase()
                )
            );

            if (activeOrder) {
                showToast("You already have an active order for this item.");
                return;
            }

            const { error } = await supabase
                .from("orders")
                .insert({
                    listing_id: listing.id,
                    buyer_id: currentUser.id,
                    seller_id: listing.sellerId,
                    status: "pending"
                });

            if (error) throw error;

            await fetchOrders();

            closeModal("itemModal");
            updateProfile();
            showToast("Your order has been placed successfully!");
        } catch (error) {
            console.error("Create order error:", error);
            showToast(error.message || "Could not place your order.");
        } finally {
            if (button) button.disabled = false;
        }
    };

    const deleteOrder = async(orderId) => {
        if (!currentUser) return;

        const order = data.orders.find((item) => item.id === orderId);

        if (!order || order.buyer_id !== currentUser.id) {
            showToast("You can only remove orders you placed.");
            return;
        }

        const button = document.querySelector(
            `[data-delete-order="${CSS.escape(orderId)}"]`
        );

        if (button) button.disabled = true;

        try {
            const { data: deletedRows, error } = await supabase
                .from("orders")
                .delete()
                .eq("id", orderId)
                .eq("buyer_id", currentUser.id)
                .select("id");

            if (error) throw error;

            // Supabase returns no error when Row Level Security silently
            // blocks a delete, so confirm a row was actually removed.
            if (!deletedRows?.length) {
                throw new Error(
                    "Order was not removed. Check the DELETE policy on the orders table in Supabase."
                );
            }

            data.orders = data.orders.filter((item) => item.id !== orderId);
            updateProfile();
            renderOrders();
            showToast("Your order has been removed.");
        } catch (error) {
            console.error("Delete order error:", error);
            showToast(error.message || "Could not remove your order.");
            if (button) button.disabled = false;
        }
    };

    // ---------- NAVIGATION ----------

    const showPage = (page) => {
        const pageMap = {
            explore: "explorePage",
            saved: "savedPage",
            list: "listPage",
            messages: "messagesPage",
            chat: "chatPage",
            profile: "profilePage",
            profileSub: "profileSubPage"
        };

        Object.values(pageMap).forEach((id) => {
            document.getElementById(id)?.classList.remove("active");
        });

        document.getElementById(pageMap[page])?.classList.add("active");

        $$(".nav-btn").forEach((button) => {
            button.classList.toggle("active", button.dataset.page === page);
        });

        activePage = page;

        if (page === "explore") renderListings();
        if (page === "saved") renderSaved();
        if (page === "messages") renderConversations();
        if (page === "profile") updateProfile();
    };

    $$("[data-page]").forEach((button) => {
        button.addEventListener("click", () => showPage(button.dataset.page));
    });

    $("#homeLogo")?.addEventListener("click", () => showPage("explore"));
    $("#headerProfile")?.addEventListener("click", () => showPage("profile"));

    $$("[data-go]").forEach((button) => {
        button.addEventListener("click", () => showPage(button.dataset.go));
    });

    // ---------- ENTER APP ----------

    const enterApp = async(user) => {
        currentUser = user;
        sellerProfiles.set(user.id, user);

        $("#authScreen")?.classList.add("hidden");
        $("#appScreen")?.classList.remove("hidden");

        updateProfile();
        await fetchListings();
        await fetchOrders();
        await fetchConversations();

        renderNotifications();
        showPage("explore");
    };

    // ---------- SIGN UP ----------

    $("#signupForm")?.addEventListener("submit", async(event) => {
        event.preventDefault();

        const name = $("#signupName").value.trim();
        const college = $("#signupCollege").value;
        const email = $("#signupEmail").value.trim().toLowerCase();
        const password = $("#signupPassword").value;
        const confirmPassword = $("#confirmPassword").value;
        const collegeDomain = COLLEGE_DOMAINS[college] || "";

        if (!name) return showToast("Please enter your name.");
        if (!college) return showToast("Please select your university.");

        const emailError = validateCollegeEmail(email, college);
        if (emailError) return showToast(emailError);

        if (
            password.length < 8 ||
            !/[a-z]/.test(password) ||
            !/[A-Z]/.test(password) ||
            !/[0-9]/.test(password)
        ) {
            return showToast(
                "Use at least 8 characters with uppercase, lowercase and a number."
            );
        }

        if (password !== confirmPassword) {
            return showToast("Passwords do not match.");
        }

        const submitButton = $("#signupForm").querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;

        try {
            const { data: signupData, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        college_name: college,
                        college_domain: collegeDomain
                    }
                }
            });

            if (error) throw error;

            $("#signupForm").reset();

            if (signupData.session && signupData.user) {
                const profile = await getProfile(signupData.user);
                await enterApp(profile);
                showToast("Account created successfully!");
            } else {
                showAuthTab("login");
                $("#loginEmail").value = email;
                showToast("Account created! Check your email and verify your address.");
            }
        } catch (error) {
            console.error("Signup error:", error);
            showToast(error.message || "Could not create your account.");
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // ---------- LOG IN ----------

    $("#loginForm")?.addEventListener("submit", async(event) => {
        event.preventDefault();

        const college = $("#loginCollege").value;
        const email = $("#loginEmail").value.trim().toLowerCase();
        const password = $("#loginPassword").value;

        const emailError = validateCollegeEmail(email, college);
        if (emailError) return showToast(emailError);

        const submitButton = $("#loginForm").querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;

        try {
            const { data: loginData, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            if (!loginData.user.email_confirmed_at) {
                await supabase.auth.signOut();
                return showToast("Please verify your email before logging in.");
            }

            const profile = await getProfile(loginData.user);

            if (profile.college !== college) {
                await supabase.auth.signOut();
                return showToast(
                    "The selected university does not match your registered account."
                );
            }

            await enterApp(profile);
            showToast("Welcome back!");
        } catch (error) {
            console.error("Login error:", error);
            showToast(error.message || "Could not log in. Check your details.");
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // ---------- LOG OUT ----------

    $("#logoutBtn")?.addEventListener("click", async() => {
        try {
            if (messageSubscription) {
                await supabase.removeChannel(messageSubscription);
                messageSubscription = null;
            }

            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            activeChatId = null;
            activeChatListing = null;
            activeMessages = [];
            showAuthScreen();
            showToast("You have been logged out.");
        } catch (error) {
            console.error("Logout error:", error);
            showToast("Could not log out. Please try again.");
        }
    });

    authSubscription = supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
            activeChatId = null;
            activeChatListing = null;
            activeMessages = [];
            showAuthScreen();
        }
    }).data.subscription;

    // ---------- LISTING CARDS ----------

    const listingCard = (item) => {
        const isSaved = data.saved.includes(item.id);

        const image = item.photo ?
            `<img src="${escapeHTML(item.photo)}" alt="${escapeHTML(item.name)}">` :
            `<div class="listing-emoji">✿</div>`;

        return `
      <article class="listing-card" data-open-listing="${escapeHTML(item.id)}">
        <div class="listing-image">
          ${image}
          <button class="save-btn ${isSaved ? "saved" : ""}"
            data-save="${escapeHTML(item.id)}" aria-label="Save item">
            ${isSaved ? "♥" : "♡"}
          </button>
        </div>
        <div class="listing-info">
          <p class="eyebrow">${escapeHTML(item.category)}</p>
          <h3>${escapeHTML(item.name)}</h3>
          <div class="listing-card-bottom">
            <strong>${money(item.price)}</strong>
            <span>${escapeHTML(item.condition || "")}</span>
          </div>
          <small>${escapeHTML(item.ownerName || "Seller profile unavailable")}</small>
        </div>
      </article>
    `;
    };

    const renderListings = () => {
        if (!$("#listingGrid")) return;

        const search = ($("#searchInput")?.value || "").toLowerCase();
        const type = $("#typeFilter")?.value || "All";
        const condition = $("#conditionFilter")?.value || "All";
        const sort = $("#sortSelect")?.value || "newest";

        let listings = [...data.listings].filter((item) => {
            const matchesCategory =
                activeCategory === "All" || item.category === activeCategory;

            const matchesSearch =
                `${item.name} ${item.description} ${item.category} ${item.ownerName}`
                .toLowerCase()
                .includes(search);

            const selectedType = type === "All" ? "All" : normalizeListingType(type);

            return (
                matchesCategory &&
                matchesSearch &&
                (selectedType === "All" || item.type === selectedType) &&
                (condition === "All" || item.condition === condition)
            );
        });

        if (sort === "low") listings.sort((a, b) => a.price - b.price);
        if (sort === "high") listings.sort((a, b) => b.price - a.price);
        if (sort === "az") listings.sort((a, b) => a.name.localeCompare(b.name));
        if (sort === "newest") listings.sort((a, b) => b.createdAt - a.createdAt);

        $("#listingGrid").innerHTML = listings.map(listingCard).join("");
        $("#listingCount").textContent = `${listings.length} items`;
        $("#emptyListings").classList.toggle("hidden", listings.length !== 0);
    };

    $("#searchInput")?.addEventListener("input", renderListings);
    $("#sortSelect")?.addEventListener("change", renderListings);
    $("#typeFilter")?.addEventListener("change", renderListings);
    $("#conditionFilter")?.addEventListener("change", renderListings);

    $$("[data-category]").forEach((button) => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.category;

            $$("[data-category]").forEach((chip) => {
                chip.classList.toggle("active", chip === button);
            });

            renderListings();
        });
    });

    $("#filterToggle")?.addEventListener("click", () => {
        $("#filterDropdown")?.classList.toggle("hidden");
    });

    $("#clearFilters")?.addEventListener("click", () => {
        $("#searchInput").value = "";
        $("#sortSelect").value = "newest";
        $("#typeFilter").value = "All";
        $("#conditionFilter").value = "All";
        activeCategory = "All";

        $$("[data-category]").forEach((button) => {
            button.classList.toggle("active", button.dataset.category === "All");
        });

        renderListings();
    });

    document.addEventListener("click", (event) => {
        const saveButton = event.target.closest("[data-save]");

        if (saveButton) {
            event.stopPropagation();
            toggleSaved(saveButton.dataset.save);
            return;
        }

        const card = event.target.closest("[data-open-listing]");
        if (card) openListing(card.dataset.openListing);
    });

    const toggleSaved = (id) => {
        if (!currentUser) return;

        if (data.saved.includes(id)) {
            data.saved = data.saved.filter((savedId) => savedId !== id);
            showToast("Removed from saved items.");
        } else {
            data.saved.push(id);
            showToast("Added to your saved items.");
        }

        saveData();
        renderListings();
        renderSaved();
        updateProfile();
    };

    const renderSaved = () => {
        const savedListings = data.listings.filter((item) =>
            data.saved.includes(item.id)
        );

        if ($("#savedGrid")) {
            $("#savedGrid").innerHTML = savedListings.map(listingCard).join("");
        }

        $("#emptySaved")?.classList.toggle("hidden", savedListings.length !== 0);
    };

    // ---------- LISTING DETAILS ----------

    const openListing = (id) => {
        const item = data.listings.find((listing) => listing.id === id);
        if (!item) return;

        selectedListing = item;

        $("#modalCategory").textContent = item.category;
        $("#modalName").textContent = item.name;
        $("#modalPrice").textContent = money(item.price);
        $("#modalType").textContent = displayListingType(item.type);
        $("#modalCondition").textContent = item.condition;

        const sellerDetails = [
            item.ownerName || "Seller profile unavailable",
            item.ownerEmail,
            item.college
        ].filter(Boolean);

        $("#modalSeller").innerHTML = sellerDetails
            .map((detail, index) =>
                index === 0 ?
                `<strong>${escapeHTML(detail)}</strong>` :
                `<small style="display:block;font-weight:400;margin-top:4px">${escapeHTML(detail)}</small>`
            )
            .join("");

        $("#modalDescription").textContent =
            item.description || "No description provided.";

        $("#modalImage").src = item.photo || "";
        $("#modalImage").classList.toggle("hidden", !item.photo);
        $("#modalEmoji").classList.toggle("hidden", Boolean(item.photo));

        const isOwner = item.sellerId === currentUser.id;
        $("#sellerActions").classList.toggle("hidden", isOwner);
        $("#ownerActions").classList.toggle("hidden", !isOwner);

        openModal("itemModal");
    };

    $("#contactSellerBtn")?.addEventListener("click", async() => {
        if (!selectedListing) return;

        if (selectedListing.sellerId === currentUser.id) {
            return showToast("This is your own listing.");
        }

        await openChat(selectedListing);
    });

    $("#orderItemBtn")?.addEventListener("click", async() => {
        if (!selectedListing || !currentUser) return;
        await createOrder(selectedListing);
    });

    $("#viewInterestedBtn")?.addEventListener("click", () => {
        if (!selectedListing) return;
        closeModal("itemModal");
        showInterestedPeople(selectedListing.id);
    });

    // ---------- CREATE LISTING / PHOTO ----------

    $("#photoUpload")?.addEventListener("click", (event) => {
        if (event.target.closest("#photoRemoveBtn")) return;
        $("#itemPhoto")?.click();
    });

    $("#itemPhoto")?.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            event.target.value = "";
            selectedImageFile = null;
            return showToast("Please choose a JPG, PNG or WebP image.");
        }

        if (file.size > 10 * 1024 * 1024) {
            event.target.value = "";
            selectedImageFile = null;
            return showToast("Image must be smaller than 10 MB.");
        }

        selectedImageFile = file;

        const reader = new FileReader();

        reader.onload = () => {
            $("#photoPreview").src = reader.result;
            $("#photoPreview").classList.remove("hidden");
            $(".photo-placeholder")?.classList.add("hidden");
            $("#photoRemoveBtn")?.classList.remove("hidden");
        };

        reader.readAsDataURL(file);
    });

    $("#photoRemoveBtn")?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        selectedImageFile = null;
        $("#itemPhoto").value = "";
        $("#photoPreview").src = "";
        $("#photoPreview").classList.add("hidden");
        $("#photoRemoveBtn").classList.add("hidden");
        $(".photo-placeholder")?.classList.remove("hidden");
    });

    $("#listingForm")?.addEventListener("submit", async(event) => {
        event.preventDefault();

        if (!currentUser) return showToast("Please log in first.");

        const name = $("#itemName").value.trim();
        const price = Number($("#itemPrice").value);

        if (!name) return showToast("Please enter an item name.");
        if (!Number.isFinite(price) || price < 0) {
            return showToast("Please enter a valid price.");
        }

        const submitButton = $("#listingForm").querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;

        try {
            const listing = {
                name,
                category: $("#itemCategory").value,
                price,
                condition: $("#itemCondition").value,
                type: normalizeListingType($("#itemType").value),
                description: $("#itemDescription").value.trim()
            };

            await createSupabaseListing(listing, selectedImageFile);

            $("#listingForm").reset();
            selectedImageFile = null;
            $("#itemPhoto").value = "";
            $("#photoPreview").src = "";
            $("#photoPreview").classList.add("hidden");
            $("#photoRemoveBtn")?.classList.add("hidden");
            $(".photo-placeholder")?.classList.remove("hidden");

            renderListings();
            updateProfile();
            showToast("Your listing has been published!");
            showPage("explore");
        } catch (error) {
            console.error("Create listing error:", error);
            showToast(error.message || "Could not publish your listing.");
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // ---------- PROFILE ----------

    const setAvatar = (element, user) => {
        if (!element || !user) return;

        if (user.avatarUrl) {
            element.innerHTML = `<img src="${escapeHTML(user.avatarUrl)}" alt="${escapeHTML(user.name || "Profile")}" class="profile-avatar-image">`;
        } else {
            const initials = (user.name || user.email || "?")
                .trim()
                .split(/\s+/)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

            element.textContent = initials || "?";
        }
    };

    const updateProfile = () => {
        if (!currentUser) return;

        $("#profileName").textContent = currentUser.name || "Name unavailable";
        $("#profileEmail").textContent = currentUser.email;
        $("#profileCollege").textContent = currentUser.college;

        setAvatar($("#profileAvatar"), currentUser);
        setAvatar($("#headerProfile"), currentUser);

        $("#myListingCount").textContent = getUserListings().length;
        $("#mySavedCount").textContent = getUserSaved().length;
        $("#myOrderCount").textContent = getUserOrders().length;
    };

    const renderOrders = () => {
        const orders = getUserOrders();

        const content = orders.length ?
            orders.map((order) => {
                const listing = data.listings.find(
                    (item) => item.id === order.listing_id
                );

                return `
            <div class="profile-menu-item order-item">
              <span>
                <strong>${escapeHTML(listing?.name || "Listing no longer available")}</strong>
                <small>
                  ${escapeHTML(String(order.status || "pending"))}
                  · ${new Date(order.created_at).toLocaleDateString()}
                </small>
              </span>
              <button
                class="delete-order-btn"
                data-delete-order="${escapeHTML(order.id)}"
                type="button"
              >Remove order</button>
            </div>
          `;
            }).join("") :
            "<p class='muted'>You haven't placed any orders yet.</p>";

        $("#profileSubContent").innerHTML = content;
    };

    const renderMyListings = () => {
        const listings = getUserListings();

        const content = listings.length ?
            listings.map((item) => `
          <div class="profile-menu-item listing-management-item">
            <span>
              <strong>${escapeHTML(item.name)}</strong>
              <small>${money(item.price)} · ${escapeHTML(item.condition)}</small>
            </span>
            <div class="listing-management-actions">
              <button
                class="view-interested-btn"
                data-view-interested="${escapeHTML(item.id)}"
                type="button"
              >View interested</button>
              <button
                class="delete-listing-btn"
                data-delete-listing="${escapeHTML(item.id)}"
                type="button"
              >Delete listing</button>
            </div>
          </div>
        `).join("") :
            "<p class='muted'>You haven't listed anything yet.</p>";

        $("#profileSubContent").innerHTML = content;
    };

    const showProfileSubpage = (view) => {
        const titles = {
            orders: "My orders",
            listings: "My listings",
            interested: "Interested people",
            about: "About Pass the Parcel",
            help: "Help & support"
        };

        $("#profileSubTitle").textContent = titles[view] || "Your account";

        if (view === "orders") {
            renderOrders();
            showPage("profileSub");
            return;
        }

        if (view === "listings") {
            renderMyListings();
            showPage("profileSub");
            return;
        }

        if (view === "interested") {
            $("#profileSubContent").innerHTML =
                "<p class='muted'>Select View interested on one of your listings to see people who placed orders.</p>";
            showPage("profileSub");
            return;
        }

        if (view === "about") {
            $("#profileSubContent").innerHTML = `
        <div class="profile-card">
          <h2>Pass the Parcel</h2>
          <p>A student marketplace built to help campus communities buy, sell, swap and share useful things.</p>
          <p>A little less waste. A little more community.</p>
        </div>
      `;
        }

        if (view === "help") {
            $("#profileSubContent").innerHTML = `
        <div class="profile-card">
          <h3>How do I list an item?</h3>
          <p>Open List an Item, add a photo and item details, then publish your listing.</p>
          <h3>How do I save an item?</h3>
          <p>Tap the heart icon on a listing to save it.</p>
          <h3>How do I contact a seller?</h3>
          <p>Open a listing and select Message seller to start a conversation.</p>
        </div>
      `;
        }

        showPage("profileSub");
    };

    // ---------- INTERESTED PEOPLE ----------

    const showInterestedPeople = async(listingId) => {
            const listing = data.listings.find((item) => item.id === listingId);

            if (!listing || listing.sellerId !== currentUser.id) {
                return showToast("You can only view interest in your own listings.");
            }

            $("#profileSubTitle").textContent = `Interested in ${listing.name}`;
            $("#profileSubContent").innerHTML =
                "<p class='muted'>Loading interested people...</p>";
            showPage("profileSub");

            try {
                const { data: orders, error } = await supabase
                    .from("orders")
                    .select("id, buyer_id, status, created_at")
                    .eq("listing_id", listingId)
                    .eq("seller_id", currentUser.id)
                    .order("created_at", { ascending: false });

                if (error) throw error;

                const buyerIds = [...new Set((orders || []).map((order) => order.buyer_id))];
                await fetchProfiles(buyerIds);

                if (!orders?.length) {
                    $("#profileSubContent").innerHTML =
                        "<p class='muted'>Nobody has placed an order for this listing yet.</p>";
                    return;
                }

                $("#profileSubContent").innerHTML = orders.map((order) => {
                            const buyer = sellerProfiles.get(order.buyer_id);

                            return `
          <div class="profile-menu-item interested-person-item">
            <span>
              <strong>${escapeHTML(buyer?.name || "Name unavailable")}</strong>
              ${buyer?.email
                ? `<small>${escapeHTML(buyer.email)}</small>`
                : ""}
              <small>
                Order status: ${escapeHTML(order.status || "pending")}
                · ${new Date(order.created_at).toLocaleDateString()}
              </small>
            </span>

            <button
              type="button"
              data-message-buyer="${escapeHTML(order.buyer_id)}"
              data-message-listing="${escapeHTML(listing.id)}"
            >Message</button>
          </div>
        `;
      }).join("");
    } catch (error) {
      console.error("Interested people error:", error);
      $("#profileSubContent").innerHTML =
        `<p class="muted">${escapeHTML(error.message || "Could not load interested people.")}</p>`;
    }
  };

  $$("[data-profile-view]").forEach((button) => {
    button.addEventListener("click", () => {
      showProfileSubpage(button.dataset.profileView);
    });
  });

  $("#backToProfile")?.addEventListener("click", () => showPage("profile"));

  $("#profileSubContent")?.addEventListener("click", async (event) => {
    const orderButton = event.target.closest("[data-delete-order]");

    if (orderButton) {
      await deleteOrder(orderButton.dataset.deleteOrder);
      return;
    }

    const interestedButton = event.target.closest("[data-view-interested]");

    if (interestedButton) {
      await showInterestedPeople(interestedButton.dataset.viewInterested);
      return;
    }

    const messageButton = event.target.closest("[data-message-buyer]");

    if (messageButton) {
      const buyerId = messageButton.dataset.messageBuyer;
      const listingId = messageButton.dataset.messageListing;
      const listing = data.listings.find((item) => item.id === listingId);

      if (!listing) {
        showToast("This listing is no longer available.");
        return;
      }

      await openChatWithUser(buyerId, listing);
      return;
    }

    const deleteButton = event.target.closest("[data-delete-listing]");
    if (!deleteButton) return;

    const listing = data.listings.find(
      (item) => item.id === deleteButton.dataset.deleteListing
    );

    if (!listing) return showToast("Listing not found.");

    deleteButton.disabled = true;

    try {
      await deleteSupabaseListing(listing);
      renderMyListings();
      updateProfile();
      showToast("Listing deleted.");
    } catch (error) {
      console.error("Delete listing error:", error);
      showToast(error.message || "Could not delete listing.");
      deleteButton.disabled = false;
    }
  });

  // ---------- SUPABASE MESSAGING ----------

  const getConversationListing = (listingId) =>
    data.listings.find((item) => item.id === listingId) ||
    conversationListings.get(listingId) ||
    null;

  const getOtherParticipantId = (conversation) =>
    conversation.participant_one_id === currentUser.id
      ? conversation.participant_two_id
      : conversation.participant_one_id;

  const getConversationMemberships = async () => {
    const { data: memberships, error } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", currentUser.id);

    if (error) throw error;

    return (memberships || []).map((item) => item.conversation_id);
  };

  const fetchConversationListings = async (listingIds) => {
    const missingIds = [...new Set((listingIds || []).filter(Boolean))]
      .filter((id) => !getConversationListing(id));

    if (!missingIds.length) return;

    const { data: rows, error } = await supabase
      .from("listings")
      .select(`
        id, seller_id, title, description, category, price,
        condition, listing_type, image_url, college_domain,
        status, created_at
      `)
      .in("id", missingIds);

    if (error) {
      console.error("Conversation listing retrieval error:", error);
      return;
    }

    await fetchProfiles((rows || []).map((row) => row.seller_id));

    for (const row of rows || []) {
      const photo = await createSignedImageUrl(row.image_url);
      conversationListings.set(row.id, mapSupabaseListing(row, photo));
    }
  };

  const fetchConversations = async () => {
    if (!currentUser || !$("#conversationList")) return;

    try {
      const conversationIds = await getConversationMemberships();

      if (!conversationIds.length) {
        $("#conversationList").innerHTML = "";
        $("#emptyConversations")?.classList.remove("hidden");
        return;
      }

      const { data: conversations, error } = await supabase
        .from("conversations")
        .select(`
          id, listing_id, created_by, created_at,
          participant_one_id, participant_two_id
        `)
        .in("id", conversationIds)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const participantIds = (conversations || []).map(
        (conversation) => getOtherParticipantId(conversation)
      );

      await fetchProfiles(participantIds);

      const { data: messages, error: messageError } = await supabase
        .from("messages")
        .select(`
          id, conversation_id, sender_id, content,
          message_type, listing_id, created_at
        `)
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false });

      if (messageError) throw messageError;

      await fetchConversationListings(
        (messages || [])
          .filter((message) => message.message_type === "listing")
          .map((message) => message.listing_id)
      );

      const latestByConversation = new Map();

      for (const message of messages || []) {
        if (!latestByConversation.has(message.conversation_id)) {
          latestByConversation.set(message.conversation_id, message);
        }
      }

      $("#conversationList").innerHTML = (conversations || []).map(
        (conversation) => {
          const otherId = getOtherParticipantId(conversation);
          const otherUser = sellerProfiles.get(otherId);
          const otherName = otherUser?.name || "Name unavailable";
          const latest = latestByConversation.get(conversation.id);

          let preview = "Start a conversation";

          if (latest?.message_type === "listing") {
            const listing = getConversationListing(latest.listing_id);
            preview = listing
              ? `Shared: ${listing.name}`
              : "Shared a listing";
          } else if (latest?.content) {
            preview = latest.content;
          }

          return `
            <button
              class="conversation-item"
              data-open-chat="${escapeHTML(conversation.id)}"
            >
              <div class="chat-avatar">
                ${escapeHTML(otherName.charAt(0).toUpperCase())}
              </div>

              <div class="conversation-details">
                <strong>${escapeHTML(otherName)}</strong>
                <small>${escapeHTML(preview)}</small>
              </div>
            </button>
          `;
        }
      ).join("");

      $("#emptyConversations")?.classList.toggle(
        "hidden",
        Boolean(conversations?.length)
      );
    } catch (error) {
      console.error("Fetch conversations error:", error);
      showToast(error.message || "Could not load conversations.");
    }
  };

  const loadChatMessages = async (conversationId) => {
    const { data: messages, error } = await supabase
      .from("messages")
      .select(`
        id, conversation_id, sender_id, content,
        message_type, listing_id, created_at
      `)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    activeMessages = messages || [];

    await fetchConversationListings(
      activeMessages
        .filter((message) => message.message_type === "listing")
        .map((message) => message.listing_id)
    );

    renderChatMessages();
  };

  const startMessageSubscription = (conversationId) => {
    if (messageSubscription) {
      supabase.removeChannel(messageSubscription);
      messageSubscription = null;
    }

    messageSubscription = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`
        },
        async (payload) => {
          if (
            activeChatId !== conversationId ||
            activeMessages.some((message) => message.id === payload.new.id)
          ) return;

          const message = payload.new;

          if (message.message_type === "listing" && message.listing_id) {
            await fetchConversationListings([message.listing_id]);
          }

          activeMessages.push(message);
          renderChatMessages();

          if (activePage === "messages") {
            fetchConversations();
          }
        }
      )
      .subscribe();
  };

  // Both participants use the same RPC.
  // It reuses the conversation for this buyer-seller pair.
  const createConversation = async (otherUserId, listing) => {
    const { data: conversationId, error } = await supabase.rpc(
      "get_or_create_conversation",
      {
        _other_user_id: otherUserId,
        _listing_id: listing.id
      }
    );

    if (error) throw error;

    if (!conversationId) {
      throw new Error("Supabase did not return a conversation ID.");
    }

    return conversationId;
  };

  const openChatForConversation = async (
    conversationId,
    listing = null,
    fallbackOtherId = null
  ) => {
    const { data: conversation, error } = await supabase
      .from("conversations")
      .select(`
        id, listing_id, created_by, created_at,
        participant_one_id, participant_two_id
      `)
      .eq("id", conversationId)
      .maybeSingle();

    if (error) throw error;

    const otherId = conversation
      ? getOtherParticipantId(conversation)
      : fallbackOtherId;

    if (!otherId) {
      throw new Error("Could not identify the other participant.");
    }

    await fetchProfiles([otherId]);

    // When opened from the conversation list, show which item the chat is about.
    if (!listing && conversation?.listing_id) {
      await fetchConversationListings([conversation.listing_id]);
      listing = getConversationListing(conversation.listing_id);
    }

    const otherUser = sellerProfiles.get(otherId);
    const otherName = otherUser?.name || "Name unavailable";

    activeChatId = conversationId;
    activeChatListing = listing;

    $("#activeChatName").textContent = otherName;
    $("#activeChatAvatar").textContent =
      otherName.charAt(0).toUpperCase();

    $("#activeChatProduct").textContent =
      listing?.name || "Conversation";

    await loadChatMessages(conversationId);
    startMessageSubscription(conversationId);

    showPage("chat");
  };

  const openChat = async (listing) => {
    if (!currentUser || !listing) return;

    if (listing.sellerId === currentUser.id) {
      return showToast("You cannot message yourself.");
    }

    const button = $("#contactSellerBtn");
    if (button) button.disabled = true;

    try {
      const conversationId = await createConversation(
        listing.sellerId,
        listing
      );

      await openChatForConversation(
        conversationId,
        listing,
        listing.sellerId
      );

      closeModal("itemModal");
    } catch (error) {
      console.error("Open chat error:", error);
      showToast(error.message || "Could not start this conversation.");
    } finally {
      if (button) button.disabled = false;
    }
  };

  const openChatWithUser = async (buyerId, listing) => {
    if (!currentUser || !buyerId || !listing) return;

    if (listing.sellerId !== currentUser.id) {
      return showToast("You can only message buyers of your own listings.");
    }

    try {
      const conversationId = await createConversation(buyerId, listing);

      await openChatForConversation(
        conversationId,
        listing,
        buyerId
      );
    } catch (error) {
      console.error("Open buyer chat error:", error);
      showToast(error.message || "Could not open this conversation.");
    }
  };

  const renderConversations = async () => {
    await fetchConversations();
  };

  $("#conversationList")?.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-open-chat]");
    if (!button) return;

    try {
      await openChatForConversation(button.dataset.openChat);
    } catch (error) {
      console.error("Open existing conversation error:", error);
      showToast(error.message || "Could not open this conversation.");
    }
  });

  const renderChatMessages = () => {
    if (!$("#chatMessages")) return;

    $("#chatMessages").innerHTML = activeMessages.map((message) => {
      if (message.message_type === "listing") {
        const listing = getConversationListing(message.listing_id);

        return `
          <div class="chat-listing-context">
            ${
              listing
                ? `
                  <div class="chat-listing-card">
                    ${
                      listing.photo
                        ? `<img src="${escapeHTML(listing.photo)}" alt="${escapeHTML(listing.name)}">`
                        : ""
                    }
                    <div>
                      <strong>${escapeHTML(listing.name)}</strong>
                      <small>${money(listing.price)}</small>
                      <small>${escapeHTML(listing.category || "")}</small>
                    </div>
                  </div>
                `
                : `
                  <div class="chat-listing-card">
                    <strong>Listing no longer available</strong>
                  </div>
                `
            }
            <small class="chat-context-time">
              ${new Date(message.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
              })}
            </small>
          </div>
        `;
      }

      return `
        <div class="chat-message ${
          message.sender_id === currentUser.id ? "sent" : "received"
        }">
          <p>${escapeHTML(message.content || "")}</p>
          <small>
            ${new Date(message.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit"
            })}
          </small>
        </div>
      `;
    }).join("");

    $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  };

  $("#chatCompose")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const input = $("#chatMessageInput");
    const messageText = input.value.trim();

    if (!messageText || !activeChatId || !currentUser) return;

    const sendButton = $("#chatCompose").querySelector(
      'button[type="submit"]'
    );

    if (sendButton) sendButton.disabled = true;

    try {
      const { data: insertedMessage, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: activeChatId,
          sender_id: currentUser.id,
          content: messageText,
          message_type: "text",
          listing_id: null
        })
        .select(`
          id, conversation_id, sender_id, content,
          message_type, listing_id, created_at
        `)
        .single();

      if (error) throw error;

      if (!activeMessages.some((message) => message.id === insertedMessage.id)) {
        activeMessages.push(insertedMessage);
      }

      input.value = "";
      renderChatMessages();
    } catch (error) {
      console.error("Send message error:", error);
      showToast(error.message || "Could not send your message.");
    } finally {
      if (sendButton) sendButton.disabled = false;
    }
  });

  $("#backToConversations")?.addEventListener("click", async () => {
    if (messageSubscription) {
      await supabase.removeChannel(messageSubscription);
      messageSubscription = null;
    }

    activeChatId = null;
    activeChatListing = null;
    activeMessages = [];

    showPage("messages");
  });

  // ---------- NOTIFICATIONS ----------

  const renderNotifications = () => {
    const notifications = data.notifications.filter(
      (item) => item.email === currentUser?.email
    );

    $("#notificationList").innerHTML = notifications.length
      ? notifications.slice().reverse().map((item) => `
          <div class="notification-item">
            <p>${escapeHTML(item.message)}</p>
            <small>${new Date(item.date).toLocaleString()}</small>
          </div>
        `).join("")
      : "<p class='muted'>No notifications yet.</p>";

    $("#notificationDot")?.classList.toggle(
      "hidden",
      !notifications.some((item) => !item.read)
    );
  };

  $("#notificationBtn")?.addEventListener("click", () => {
    $("#notificationPanel")?.classList.toggle("hidden");

    data.notifications.forEach((item) => {
      if (item.email === currentUser?.email) item.read = true;
    });

    saveData();
    renderNotifications();
  });

  $("#closeNotifications")?.addEventListener("click", () => {
    $("#notificationPanel")?.classList.add("hidden");
  });

  // ---------- PASSWORD RESET ----------

  $("#forgotPasswordBtn")?.addEventListener("click", () => {
    $("#resetEmail").value = $("#loginEmail").value;
    $("#otpVerifyArea")?.classList.add("hidden");
    openModal("otpModal");

    showToast(
      "Password reset by email is being configured. The demo OTP is disabled."
    );
  });

  $("#otpRequestForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    showToast("Email password recovery is not connected yet.");
  });

  $("#resetPasswordBtn")?.addEventListener("click", () => {
    showToast("Email password recovery is not connected yet.");
  });

  // ---------- THEME ----------

  const savedTheme = localStorage.getItem("parcelTheme");

  const applyTheme = (theme) => {
    document.body.classList.toggle("dark", theme === "dark");
    localStorage.setItem("parcelTheme", theme);
  };

  applyTheme(savedTheme === "dark" ? "dark" : "light");

  $("#themeToggle")?.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark");
    applyTheme(isDark ? "light" : "dark");
  });

  // ---------- CHATBOT ----------

  $("#chatbotToggle")?.addEventListener("click", () => {
    $("#chatbotPanel")?.classList.toggle("hidden");
  });

  $("#closeChatbot")?.addEventListener("click", () => {
    $("#chatbotPanel")?.classList.add("hidden");
  });

  const getBotReply = (message) => {
    const text = message.toLowerCase();

    if (text.includes("list") || text.includes("sell")) {
      return "To list an item, open List an Item, add a photo and item details, then publish your listing. ✿";
    }

    if (text.includes("save") || text.includes("favourite")) {
      return "Tap the heart on a listing to save it. You can find saved items in the Saved tab.";
    }

    if (text.includes("message") || text.includes("contact")) {
      return "Open an item and select Message seller to start a conversation.";
    }

    if (text.includes("order") || text.includes("buy")) {
      return "You can place an order from an item's details. Find your orders under Profile → My Orders.";
    }

    if (text.includes("password") || text.includes("login")) {
      return "Use Forgot password on the login screen. Email-based password recovery is being configured.";
    }

    if (text.includes("college") || text.includes("email")) {
      return "Choose your university during signup. The email address must match the supported college domain.";
    }

    return "I'm Parcel Assistant, the Pass the Parcel help bot. I can help with listing items, saving products, messaging sellers, orders and account questions. ✿";
  };

  const botHistory = [];

  $("#botForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const input = $("#botInput");
    const message = input.value.trim();
    if (!message) return;

    const messages = $("#botMessages");

    const userMessage = document.createElement("div");
    userMessage.className = "user-message";
    userMessage.textContent = message;
    messages.appendChild(userMessage);

    input.value = "";

    const botMessage = document.createElement("div");
    botMessage.className = "bot-message";
    botMessage.textContent = "...";
    messages.appendChild(botMessage);
    messages.scrollTop = messages.scrollHeight;

    botHistory.push({ role: "user", content: message });

    let reply;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: botHistory })
      });
      if (!res.ok) throw new Error("Chat request failed");
      const result = await res.json();
      reply = result.reply;
    } catch (error) {
      console.error("Assistant error:", error);
      reply = getBotReply(message); // fall back to the built-in keyword answers
    }

    botHistory.push({ role: "assistant", content: reply });
    botMessage.textContent = reply;
    messages.scrollTop = messages.scrollHeight;
  });

  // ---------- INITIAL STATE ----------

  showAuthTab("login");
  $("#appScreen")?.classList.add("hidden");
  $("#authScreen")?.classList.remove("hidden");

  supabase.auth.getSession().then(async ({ data: sessionData, error }) => {
    if (error) {
      console.error("Session restoration error:", error);
      showToast("Could not restore your session. Please log in.");
      return;
    }

    const session = sessionData.session;
    if (!session) return;

    if (!session.user.email_confirmed_at) {
      await supabase.auth.signOut();
      return;
    }

    try {
      const profile = await getProfile(session.user);
      await enterApp(profile);
    } catch (error) {
      console.error("Session profile error:", error);
      await supabase.auth.signOut();
      showToast(error.message);
    }
  });

  return () => {
    authSubscription?.unsubscribe();

    if (messageSubscription) {
      supabase.removeChannel(messageSubscription);
      messageSubscription = null;
    }

    authSubscription = null;
    window.__parcelAppInitialized = false;
  };
}