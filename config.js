// Réglages du site. Tant qu'une adresse est vide, le bouton correspondant affiche « Bientôt disponible ».
window.ONE_SITE = {
  // Fichier d'installation du logiciel pour Windows. Il doit être fabriqué avec l'adresse du serveur en ligne
  // (VITE_API_URL), jamais avec localhost ; construire.mjs le copie depuis le dossier installateur/.
  installer: 'telechargements/Ponctua-installation.exe',
  // Adresse de l'application sur téléphone : c'est celle du serveur.
  appUrl: 'https://gesschool.onetechnologie.com',
  // Le serveur qui reçoit les demandes de devis et les envoie par e-mail à One Technologie.
  quoteUrl: 'https://gesschool.onetechnologie.com/api/public/quote',
  // Les témoignages : lus et envoyés sur le même serveur, publiés seulement après validation dans l'Espace One Technologie.
  testimonialsUrl: 'https://gesschool.onetechnologie.com/api/public/testimonials',
  // Les notes en étoiles des projets et des services : lues et envoyées sur le même serveur, publiées après validation.
  ratingsUrl: 'https://gesschool.onetechnologie.com/api/public/ratings',
  // Adresse et numéro proposés si l'envoi direct échoue.
  email: 'contact@onetechnologie.com',
  whatsapp: '2250142905825',
};
