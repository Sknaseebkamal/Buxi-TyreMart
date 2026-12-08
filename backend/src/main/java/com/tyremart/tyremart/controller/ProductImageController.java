package com.tyremart.tyremart.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/products")
public class ProductImageController {


private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

private static final Set<String> ALLOWED_TYPES = Set.of(
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
);

@PostMapping(
        value = "/upload-image",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<Map<String, String>> uploadImage(
        @RequestParam("image") MultipartFile image) {

    if (image == null || image.isEmpty()) {
        return ResponseEntity.badRequest()
                .body(Map.of("message", "Please select an image."));
    }

    if (image.getSize() > MAX_FILE_SIZE) {
        return ResponseEntity.badRequest()
                .body(Map.of("message", "Image must be 5 MB or smaller."));
    }

    String contentType = image.getContentType();

    if (contentType == null
            || !ALLOWED_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
        return ResponseEntity.badRequest()
                .body(Map.of("message", "Please upload a JPEG, PNG, WEBP, or GIF image."));
    }

    String extension = switch (contentType.toLowerCase(Locale.ROOT)) {
        case "image/jpeg" -> ".jpg";
        case "image/png" -> ".png";
        case "image/webp" -> ".webp";
        case "image/gif" -> ".gif";
        default -> "";
    };

    String fileName = UUID.randomUUID() + extension;

    try {
        Path uploadDirectory = Paths.get("uploads")
                .toAbsolutePath()
                .normalize();

        Files.createDirectories(uploadDirectory);

        Path destination = uploadDirectory.resolve(fileName).normalize();

        if (!destination.startsWith(uploadDirectory)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid file path."));
        }

        Files.copy(image.getInputStream(), destination);

        return ResponseEntity.ok(
                Map.of("imageUrl", "/uploads/" + fileName)
        );

    } catch (IOException exception) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Unable to save the image."));
    }
}


}
