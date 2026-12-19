/*======================== toggle icon navbar =======================*/
let menuIcon = document.querySelector('#menu-icon');
let navbar = document.querySelector('.navbar');

menuIcon.onclick = () => {
    menuIcon.classList.toggle('bx-x');
    navbar.classList.toggle('active');
};

/*========================scroll section avtive link =======================*/

let sections = document.querySelectorAll('section');
let navLinks = document.querySelectorAll('header nav a');

window.onscroll = () => {
    sections.forEach(sec => {
        let top = window.scrollY;
        let offset = sec.offsetTop - 150;
        let height = sec.offsetHeight;
        let id = sec.getAttribute('id');


        if(top >= offset && top < offset + height) {
            navLinks.forEach(links => {
                links.classList.remove('active');
                document.querySelector('header nav a[href*=' + id + ']').classList.add('active');
            });
        };

    });

    /*======================== sticky navbar =======================*/
    let header = document.querySelector('header');

    header.classList.toggle('sticky', window.scrollY > 100);

    /*======================== remove toggle icon navbar when click navbar link (scroll) =======================*/
    menuIcon.classList.remove('bx-x');
    navbar.classList.remove('active');




};

function formatExperienceDuration(startValue, endValue) {
    const parseDate = (value) => {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(Date.UTC(year, month - 1, day));
    };

    const start = parseDate(startValue);
    const end = endValue ? parseDate(endValue) : new Date();

    let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12
        + end.getUTCMonth() - start.getUTCMonth() + 1;
    months = Math.max(months, 1);

    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;

    if (years > 0) {
        if (remainingMonths === 0) {
            return `${years} yr${years === 1 ? "" : "s"}`;
        }
        return `${years} yr${years === 1 ? "" : "s"} ${remainingMonths} mo${remainingMonths === 1 ? "" : "s"}`;
    }

    return `${months} mo${months === 1 ? "" : "s"}`;
}

document.querySelectorAll(".experience-duration").forEach((duration) => {
    duration.textContent = formatExperienceDuration(
        duration.dataset.start,
        duration.dataset.end
    );
});

/*======================== scroll reveal =======================*/

ScrollReveal({
    reset: false,
    distance: '20px',
    duration: 2000,
    delay: 200
   
});

// Reveal education timeline items from the left
ScrollReveal().reveal('.education .timeline-item', { 
    origin: 'left', 
    interval: 200 
});

// Reveal experience timeline items from the right
ScrollReveal().reveal('.experience .timeline-item', { 
    origin: 'right', 
    interval: 200 
});

ScrollReveal().reveal('.home-content, .heading', { origin: 'top' });
ScrollReveal().reveal('.home-img, .services-container, .portfolio-box, .contact form', { origin: 'bottom'});
ScrollReveal().reveal('.home-content h1, .about-img', { origin: 'left'});
ScrollReveal().reveal('.home-content p, .about-content', { origin: 'right'});

/*====== typed js =========*/
const typed = new Typed('.multiple-text', {
    strings: ['Embedded Software Engineer','Embedded Hardware Engineer'],
    typeSpeed: 50,
    backSpeed: 50,
    backDelay: 1000,
    loop: true

});
// Add this to your existing script.js

function closepreloader(){
    document.getElementById("preloader").style.display = 'none';
}
window.addEventListener("load",function(){
    setTimeout(closepreloader, 1);
    
});

