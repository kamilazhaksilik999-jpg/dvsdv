// Personal Profile Website JavaScript

class ProfileManager {
    constructor() {
        this.apiBaseUrl = '/api';
        this.currentProfile = null;
        this.skills = [];
        this.init();
    }

    async init() {
        this.bindEventListeners();
        await this.loadProfile();
        this.updateStats();
    }

    bindEventListeners() {
        // Modal controls
        const editBtn = document.getElementById('editProfileBtn');
        const closeModalBtn = document.getElementById('closeModalBtn');
        const cancelBtn = document.getElementById('cancelBtn');
        const editModal = document.getElementById('editModal');
        const profileForm = document.getElementById('profileForm');

        // File inputs
        const photoInput = document.getElementById('photoInput');
        const resumeInput = document.getElementById('resumeInput');
        const changePhotoBtn = document.getElementById('changePhotoBtn');
        const updateResumeBtn = document.getElementById('updateResumeBtn');

        // Download buttons
        const downloadResumeBtns = [
            document.getElementById('downloadResumeBtn'),
            document.getElementById('downloadResumeBtn2')
        ];

        // Skill input
        const skillInput = document.getElementById('skillInput');

        // Event listeners
        editBtn?.addEventListener('click', () => this.openEditModal());
        closeModalBtn?.addEventListener('click', () => this.closeEditModal());
        cancelBtn?.addEventListener('click', () => this.closeEditModal());
        
        profileForm?.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        changePhotoBtn?.addEventListener('click', () => photoInput?.click());
        photoInput?.addEventListener('change', (e) => this.handlePhotoUpload(e));
        
        updateResumeBtn?.addEventListener('click', () => resumeInput?.click());
        resumeInput?.addEventListener('change', (e) => this.handleResumeUpload(e));

        downloadResumeBtns.forEach(btn => {
            btn?.addEventListener('click', () => this.downloadResume());
        });

        skillInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.addSkill();
            }
        });

        // Close modal when clicking outside
        editModal?.addEventListener('click', (e) => {
            if (e.target === editModal) {
                this.closeEditModal();
            }
        });

        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && editModal?.classList.contains('active')) {
                this.closeEditModal();
            }
        });
    }

    async loadProfile() {
        try {
            this.showLoading(true);
            const response = await fetch(`${this.apiBaseUrl}/profile`);
            const result = await response.json();
            
            if (result.success) {
                this.currentProfile = result.data;
                this.skills = [...this.currentProfile.skills];
                this.renderProfile();
                this.populateForm();
            } else {
                this.showToast('Error loading profile', 'error');
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            this.showToast('Network error while loading profile', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    renderProfile() {
        if (!this.currentProfile) return;

        // Update profile information
        document.getElementById('profileName').textContent = this.currentProfile.name;
        document.getElementById('profileBio').textContent = this.currentProfile.bio;
        document.getElementById('profileEmail').textContent = this.currentProfile.email || 'Not provided';
        document.getElementById('profilePhone').textContent = this.currentProfile.phone || 'Not provided';
        document.getElementById('profileLocation').textContent = this.currentProfile.location || 'Not provided';
        
        const githubLink = document.getElementById('githubLink');
        if (this.currentProfile.githubUrl) {
            githubLink.href = this.currentProfile.githubUrl;
            githubLink.textContent = this.extractGithubUsername(this.currentProfile.githubUrl);
        }

        const profilePhoto = document.getElementById('profilePhoto');
        if (this.currentProfile.photoUrl) {
            profilePhoto.src = this.currentProfile.photoUrl;
        }

        // Update skills
        this.renderSkills();

        // Update resume status
        const resumeStatus = document.getElementById('resumeStatus');
        if (this.currentProfile.resumeUrl) {
            resumeStatus.textContent = 'Resume uploaded and ready for download';
        } else {
            resumeStatus.textContent = 'No resume uploaded yet';
        }
    }

    renderSkills() {
        const skillsList = document.getElementById('skillsList');
        skillsList.innerHTML = '';
        
        this.skills.forEach(skill => {
            const skillElement = document.createElement('span');
            skillElement.className = 'skill-tag';
            skillElement.textContent = skill;
            skillsList.appendChild(skillElement);
        });
    }

    populateForm() {
        if (!this.currentProfile) return;

        document.getElementById('nameInput').value = this.currentProfile.name;
        document.getElementById('bioInput').value = this.currentProfile.bio;
        document.getElementById('emailInput').value = this.currentProfile.email || '';
        document.getElementById('phoneInput').value = this.currentProfile.phone || '';
        document.getElementById('locationInput').value = this.currentProfile.location || '';
        document.getElementById('githubInput').value = this.currentProfile.githubUrl || '';
        
        this.renderSkillsInForm();
    }

    renderSkillsInForm() {
        const skillsContainer = document.getElementById('skillsContainer');
        skillsContainer.innerHTML = '';
        
        this.skills.forEach((skill, index) => {
            const skillItem = document.createElement('div');
            skillItem.className = 'skill-item';
            skillItem.innerHTML = `
                <span>${skill}</span>
                <button type="button" onclick="profileManager.removeSkill(${index})">
                    <i class="fas fa-times"></i>
                </button>
            `;
            skillsContainer.appendChild(skillItem);
        });
    }

    addSkill() {
        const skillInput = document.getElementById('skillInput');
        const skill = skillInput.value.trim();
        
        if (skill && !this.skills.includes(skill)) {
            this.skills.push(skill);
            this.renderSkillsInForm();
            skillInput.value = '';
        }
    }

    removeSkill(index) {
        this.skills.splice(index, 1);
        this.renderSkillsInForm();
    }

    openEditModal() {
        const modal = document.getElementById('editModal');
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeEditModal() {
        const modal = document.getElementById('editModal');
        modal.classList.remove('active');
        document.body.style.overflow = '';
        this.clearFormErrors();
    }

    clearFormErrors() {
        const errorMessages = document.querySelectorAll('.error-message');
        const inputs = document.querySelectorAll('.form-group input, .form-group textarea');
        
        errorMessages.forEach(msg => msg.classList.remove('show'));
        inputs.forEach(input => input.classList.remove('error'));
    }

    validateForm(data) {
        const errors = {};
        
        if (!data.name || data.name.trim().length < 2) {
            errors.name = 'Name must be at least 2 characters long';
        }
        
        if (!data.bio || data.bio.trim().length < 10) {
            errors.bio = 'Bio must be at least 10 characters long';
        }
        
        if (data.email && !this.isValidEmail(data.email)) {
            errors.email = 'Please enter a valid email address';
        }
        
        if (data.phone && !this.isValidPhone(data.phone)) {
            errors.phone = 'Please enter a valid phone number';
        }
        
        if (data.githubUrl && !this.isValidUrl(data.githubUrl)) {
            errors.githubUrl = 'Please enter a valid URL';
        }
        
        if (this.skills.length === 0) {
            errors.skills = 'Please add at least one skill';
        }
        
        return errors;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhone(phone) {
        const phoneRegex = /^[+]?[1-9][\d\s\-\(\)]{7,15}$/;
        return phoneRegex.test(phone);
    }

    isValidUrl(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    showFormErrors(errors) {
        this.clearFormErrors();
        
        Object.keys(errors).forEach(field => {
            const input = document.getElementById(field + 'Input') || 
                         (field === 'skills' ? document.getElementById('skillInput') : null);
            const errorMsg = input?.parentNode.querySelector('.error-message');
            
            if (input) {
                input.classList.add('error');
            }
            if (errorMsg) {
                errorMsg.textContent = errors[field];
                errorMsg.classList.add('show');
            }
        });
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            bio: formData.get('bio'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            location: formData.get('location'),
            githubUrl: formData.get('githubUrl'),
            skills: this.skills
        };
        
        const errors = this.validateForm(data);
        
        if (Object.keys(errors).length > 0) {
            this.showFormErrors(errors);
            return;
        }
        
        try {
            this.showLoading(true);
            
            const response = await fetch(`${this.apiBaseUrl}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.currentProfile = result.data;
                this.renderProfile();
                this.closeEditModal();
                this.showToast('Profile updated successfully!', 'success');
                this.updateStats();
            } else {
                this.showToast('Error updating profile: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error updating profile:', error);
            this.showToast('Network error while updating profile', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async handlePhotoUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            this.showToast('Please select an image file', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            this.showToast('Image size must be less than 5MB', 'error');
            return;
        }
        
        try {
            this.showLoading(true);
            
            const formData = new FormData();
            formData.append('photo', file);
            
            const response = await fetch(`${this.apiBaseUrl}/upload/photo`, {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.currentProfile = result.data;
                this.renderProfile();
                this.showToast('Photo updated successfully!', 'success');
            } else {
                this.showToast('Error uploading photo: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error uploading photo:', error);
            this.showToast('Network error while uploading photo', 'error');
        } finally {
            this.showLoading(false);
            e.target.value = '';
        }
    }

    async handleResumeUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        if (file.type !== 'application/pdf') {
            this.showToast('Please select a PDF file', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            this.showToast('File size must be less than 5MB', 'error');
            return;
        }
        
        try {
            this.showLoading(true);
            
            const formData = new FormData();
            formData.append('resume', file);
            
            const response = await fetch(`${this.apiBaseUrl}/upload/resume`, {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.currentProfile = result.data;
                this.renderProfile();
                this.showToast('Resume uploaded successfully!', 'success');
            } else {
                this.showToast('Error uploading resume: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error uploading resume:', error);
            this.showToast('Network error while uploading resume', 'error');
        } finally {
            this.showLoading(false);
            e.target.value = '';
        }
    }

    async downloadResume() {
        if (!this.currentProfile?.resumeUrl) {
            this.showToast('No resume uploaded yet', 'error');
            return;
        }
        
        try {
            const response = await fetch(this.currentProfile.resumeUrl);
            const blob = await response.blob();
            
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `${this.currentProfile.name.replace(/\s+/g, '_')}_Resume.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
            this.showToast('Resume download started', 'success');
        } catch (error) {
            console.error('Error downloading resume:', error);
            this.showToast('Error downloading resume', 'error');
        }
    }

    async updateStats() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/profile/stats`);
            const result = await response.json();
            
            if (result.success) {
                const stats = result.data;
                
                document.getElementById('profileViews').textContent = stats.profileViews.toLocaleString();
                document.getElementById('skillsCount').textContent = stats.skillsCount;
                
                const lastUpdated = new Date(stats.lastUpdated);
                const now = new Date();
                const diffInMinutes = Math.floor((now - lastUpdated) / (1000 * 60));
                
                let timeAgo;
                if (diffInMinutes < 1) {
                    timeAgo = 'Just now';
                } else if (diffInMinutes < 60) {
                    timeAgo = `${diffInMinutes} minutes ago`;
                } else if (diffInMinutes < 1440) {
                    const hours = Math.floor(diffInMinutes / 60);
                    timeAgo = `${hours} hour${hours > 1 ? 's' : ''} ago`;
                } else {
                    const days = Math.floor(diffInMinutes / 1440);
                    timeAgo = `${days} day${days > 1 ? 's' : ''} ago`;
                }
                
                document.getElementById('lastUpdated').textContent = timeAgo;
                
                // Calculate profile completion
                let completion = 0;
                if (this.currentProfile.name) completion += 15;
                if (this.currentProfile.bio) completion += 15;
                if (this.currentProfile.email) completion += 10;
                if (this.currentProfile.phone) completion += 10;
                if (this.currentProfile.location) completion += 10;
                if (this.currentProfile.githubUrl) completion += 10;
                if (this.currentProfile.photoUrl) completion += 10;
                if (this.currentProfile.resumeUrl) completion += 20;
                
                document.getElementById('profileComplete').textContent = `${completion}%`;
            }
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    extractGithubUsername(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.pathname.replace('/', '');
        } catch {
            return 'GitHub';
        }
    }

    showLoading(show) {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.style.display = show ? 'flex' : 'none';
        }
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
        
        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);
        
        // Manual close on click
        toast.addEventListener('click', () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }
}

// Initialize the application
let profileManager;

document.addEventListener('DOMContentLoaded', () => {
    profileManager = new ProfileManager();
});

// Service Worker registration for PWA capabilities (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}