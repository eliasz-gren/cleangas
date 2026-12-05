package net.cleangas.app.config;

import net.cleangas.app.data.repository.UserRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@Profile("dev")
public class DevelopmentAccountInitializer {

    @Bean
    ApplicationRunner seedCarmanPassword(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> userRepository.findByAlias("carman")
                .filter(user -> user.getPasswordHash() == null)
                .ifPresent(user -> {
                    user.setPasswordHash(passwordEncoder.encode("carman"));
                    userRepository.save(user);
                });
    }
}
